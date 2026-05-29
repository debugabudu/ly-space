import { createHighlighter, type Highlighter } from "shiki";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeStringify from "rehype-stringify";

let highlighterPromise: Promise<Highlighter> | null = null;

async function getHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ["github-light", "github-dark"],
      langs: [
        "javascript",
        "typescript",
        "tsx",
        "bash",
        "json",
        "markdown",
        "css",
        "html",
        "text",
      ],
    });
  }
  return highlighterPromise;
}

export interface RenderedMarkdown {
  html: string;
  headings: Array<{ id: string; text: string; level: number }>;
}

export async function renderMarkdown(markdown: string): Promise<RenderedMarkdown> {
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeSlug)
    .use(rehypeAutolinkHeadings, { behavior: "wrap" })
    .use(rehypeStringify, { allowDangerousHtml: true });

  const file = await processor.process(markdown);
  let html = String(file);
  html = await highlightCodeBlocks(html);
  const headings = extractHeadings(html);

  return { html, headings };
}

function extractHeadings(html: string): Array<{ id: string; text: string; level: number }> {
  const headings: Array<{ id: string; text: string; level: number }> = [];
  const regex = /<h([23])[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g;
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

async function highlightCodeBlocks(html: string): Promise<string> {
  const highlighter = await getHighlighter();
  const codeBlockRegex =
    /<pre><code class="language-([\w-]+)">([\s\S]*?)<\/code><\/pre>/g;

  const matches: Array<{ full: string; lang: string; code: string }> = [];
  let match: RegExpExecArray | null;

  while ((match = codeBlockRegex.exec(html)) !== null) {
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
    const lang = highlighter.getLoadedLanguages().includes(item.lang)
      ? item.lang
      : "text";
    const highlighted = highlighter.codeToHtml(item.code, {
      lang,
      themes: {
        light: "github-light",
        dark: "github-dark",
      },
    });
    result = result.replace(item.full, highlighted);
  }

  return result;
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}
