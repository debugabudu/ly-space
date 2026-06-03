import { createHighlighter, type Highlighter } from "shiki";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import { getTopicPathId } from "@/lib/topic-path";

let highlighterPromise: Promise<Highlighter> | null = null;

const LANG_LABELS: Record<string, string> = {
  markdown: "Markdown",
  mermaid: "Mermaid",
  typescript: "TypeScript",
  javascript: "JavaScript",
  tsx: "TSX",
  python: "Python",
  java: "Java",
  bash: "Bash",
  json: "JSON",
  html: "HTML",
  css: "CSS",
  text: "Text",
};

/** Markdown 围栏别名 → Shiki 语言 id */
const LANG_ALIASES: Record<string, string> = {
  py: "python",
  sh: "bash",
  shell: "bash",
  zsh: "bash",
};

const SHIKI_LANGS = [
  "javascript",
  "typescript",
  "tsx",
  "python",
  "java",
  "bash",
  "json",
  "markdown",
  "css",
  "html",
  "text",
] as const;

async function getHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ["github-light", "github-dark"],
      langs: [...SHIKI_LANGS],
    });
  }
  return highlighterPromise;
}

export interface RenderedMarkdown {
  html: string;
  headings: Array<{ id: string; text: string; level: number }>;
}

export interface RenderMarkdownOptions {
  topic?: string;
}

export function rewriteTopicAssetPaths(
  markdown: string,
  topic: string,
): string {
  return markdown.replace(
    /!\[([^\]]*)\]\((?:\.\/)?(assets\/[^)\s"]+)(?:\s+"[^"]*")?\)/g,
    (_match, alt: string, assetPath: string) => {
      const relative = assetPath.replace(/^assets\//, "");
      const encoded = relative
        .split("/")
        .map((segment) => encodeURIComponent(segment))
        .join("/");
      const url = `/content-assets/${encodeURIComponent(getTopicPathId(topic))}/${encoded}`;
      return `![${alt}](${url})`;
    },
  );
}

/** 同一引用块内分段：连续 > 行之间插入空的 > 行，生成多个 <p> 而非合并成一行 */
export function normalizeBlockquoteLineBreaks(markdown: string): string {
  return markdown.replace(/^(> .+)\n(?=> )/gm, "$1\n>\n");
}

export async function renderMarkdown(
  markdown: string,
  options: RenderMarkdownOptions = {},
): Promise<RenderedMarkdown> {
  let source = normalizeBlockquoteLineBreaks(markdown);
  if (options.topic) {
    source = rewriteTopicAssetPaths(source, options.topic);
  }

  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeSlug)
    .use(rehypeStringify, { allowDangerousHtml: true });

  const file = await processor.process(source);
  let html = String(file);

  html = applyExternalLinkAttrs(html);
  html = buildMermaidPlaceholders(html);
  html = await highlightCodeBlocks(html);
  html = wrapPlainCodeBlocks(html);
  html = wrapCodePanels(html);

  const headings = extractHeadings(html);

  return { html, headings };
}

function extractHeadings(html: string): Array<{ id: string; text: string; level: number }> {
  const headings: Array<{ id: string; text: string; level: number }> = [];
  const regex = /<h([1-4])[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(html)) !== null) {
    const text = stripTags(match[3]);
    if (text) {
      headings.push({
        level: Number(match[1]),
        id: match[2],
        text,
      });
    }
  }

  return headings;
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, "").trim();
}

/** 站外 http(s) 链接在新标签页打开 */
function applyExternalLinkAttrs(html: string): string {
  return html.replace(
    /<a\s+href="(https?:\/\/[^"]+)"([^>]*)>/gi,
    (_match, href: string, rest: string) => {
      if (/target\s*=/i.test(rest)) {
        return `<a href="${href}"${rest}>`;
      }
      const rel = /rel\s*=/i.test(rest) ? rest : `${rest} rel="noopener noreferrer"`;
      return `<a href="${href}"${rel} target="_blank">`;
    },
  );
}

function langLabel(lang: string): string {
  return LANG_LABELS[lang] ?? lang.charAt(0).toUpperCase() + lang.slice(1);
}

function resolveHighlightLang(
  highlighter: Highlighter,
  lang: string,
): string {
  const normalized = LANG_ALIASES[lang] ?? lang;
  return highlighter.getLoadedLanguages().includes(normalized)
    ? normalized
    : "text";
}

/** Mermaid 在浏览器端渲染（Node 无 document，服务端 render 会失败） */
function buildMermaidPlaceholders(html: string): string {
  const regex =
    /<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g;
  const matches: Array<{ full: string; code: string }> = [];
  let match: RegExpExecArray | null;

  while ((match = regex.exec(html)) !== null) {
    matches.push({ full: match[0], code: decodeHtmlEntities(match[1]).trim() });
  }

  if (matches.length === 0) {
    return html;
  }

  let result = html;
  for (const item of matches.reverse()) {
    const encoded = encodeURIComponent(item.code);
    const panel = `<figure class="code-panel code-panel--diagram" data-lang="mermaid"><figcaption class="code-panel-label">Mermaid 图表</figcaption><div class="mermaid-diagram-host mermaid-diagram-host--loading" data-mermaid="${encoded}"><span class="mermaid-loading">图表加载中…</span></div></figure>`;
    result = result.replace(item.full, panel);
  }

  return result;
}

async function highlightCodeBlocks(html: string): Promise<string> {
  const highlighter = await getHighlighter();
  const codeBlockRegex =
    /<pre><code class="language-([\w-]+)">([\s\S]*?)<\/code><\/pre>/g;

  const matches: Array<{ full: string; lang: string; code: string }> = [];
  let match: RegExpExecArray | null;

  while ((match = codeBlockRegex.exec(html)) !== null) {
    if (match[1] === "mermaid") {
      continue;
    }
    matches.push({
      full: match[0],
      lang: match[1],
      code: decodeHtmlEntities(match[2]),
    });
  }

  if (matches.length === 0) {
    return html;
  }

  let result = html;
  for (const item of matches.reverse()) {
    const lang = resolveHighlightLang(highlighter, item.lang);
    const highlighted = highlighter.codeToHtml(item.code, {
      lang,
      themes: {
        light: "github-light",
        dark: "github-dark",
      },
    });
    result = result.replace(
      item.full,
      `<div class="code-panel-shiki" data-lang="${lang}">${highlighted}</div>`,
    );
  }

  return result;
}

/** 无语言标注的 <pre><code> 也包进面板 */
function wrapPlainCodeBlocks(html: string): string {
  return html.replace(
    /<pre><code>([\s\S]*?)<\/code><\/pre>/g,
    (_full, code: string) => {
      const escaped = code.includes("<") ? code : escapeHtml(decodeHtmlEntities(code));
      return `<figure class="code-panel" data-lang="text"><figcaption class="code-panel-label">Text</figcaption><div class="code-panel-body"><pre><code>${escaped}</code></pre></div></figure>`;
    },
  );
}

function wrapCodePanels(html: string): string {
  return html.replace(
    /<div class="code-panel-shiki" data-lang="([\w-]+)">([\s\S]*?)<\/div>/g,
    (_full, lang: string, body: string) => {
      const label = langLabel(lang);
      return `<figure class="code-panel" data-lang="${lang}"><figcaption class="code-panel-label">${label}</figcaption><div class="code-panel-body">${body}</div></figure>`;
    },
  );
}

function decodeHtmlEntities(text: string): string {
  return (
    text
      // rehype-stringify 会把代码块里的 < > 编成 &#x3C; / &#x3E;，Mermaid 箭头会失效
      .replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
        String.fromCodePoint(parseInt(hex, 16)),
      )
      .replace(/&#(\d+);/g, (_, num) =>
        String.fromCodePoint(parseInt(num, 10)),
      )
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&apos;/g, "'")
      .replace(/&amp;/g, "&")
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
