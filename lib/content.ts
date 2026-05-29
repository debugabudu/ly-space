import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { z } from "zod";
import type { Post, PostMeta, Visibility } from "@/lib/types";

const CONTENT_DIR = path.join(process.cwd(), "content");

const visibilitySchema = z.enum(["private", "public", "unlisted"]);

const frontmatterSchema = z.object({
  title: z.string().min(1, "title is required"),
  date: z.preprocess(
    (value) => {
      if (value instanceof Date) {
        return value.toISOString().slice(0, 10);
      }
      return value;
    },
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"),
  ),
  visibility: visibilitySchema,
  tags: z.array(z.string()).optional().default([]),
  summary: z.string().optional(),
  slug: z.string().min(1).optional(),
  draft: z.boolean().optional().default(false),
});

export type FrontmatterInput = z.infer<typeof frontmatterSchema>;

export function validateFrontmatter(
  data: Record<string, unknown>,
  filePath: string,
): FrontmatterInput {
  const result = frontmatterSchema.safeParse(data);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`${filePath}: ${issues}`);
  }
  return result.data;
}

function walkMarkdownFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) {
    return [];
  }

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkMarkdownFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      files.push(fullPath);
    }
  }

  return files;
}

function parsePostFile(filePath: string): Post {
  const raw = fs.readFileSync(filePath, "utf8");
  const { data, content } = matter(raw);
  const fm = validateFrontmatter(data as Record<string, unknown>, filePath);

  const relative = path.relative(CONTENT_DIR, filePath);
  const segments = relative.split(path.sep);
  const topic = segments[0] ?? "";
  const fileSlug = path.basename(filePath, ".md");
  const effectiveSlug = fm.slug ?? fileSlug;

  return {
    ...fm,
    topic,
    fileSlug,
    effectiveSlug,
    filePath,
    content: content.trim(),
  };
}

export function canView(
  post: Pick<PostMeta, "visibility" | "draft">,
  isAuthenticated: boolean,
): boolean {
  if (post.draft) {
    return false;
  }
  if (post.visibility === "public") {
    return true;
  }
  return isAuthenticated;
}

export function filterPosts(posts: PostMeta[], isAuthenticated: boolean): PostMeta[] {
  return posts.filter((post) => canView(post, isAuthenticated));
}

export function getAllPosts(): Post[] {
  const files = walkMarkdownFiles(CONTENT_DIR);
  const posts = files.map(parsePostFile);

  const slugKeys = new Set<string>();
  for (const post of posts) {
    const key = `${post.topic}/${post.effectiveSlug}`;
    if (slugKeys.has(key)) {
      throw new Error(`Duplicate slug: ${key} (${post.filePath})`);
    }
    slugKeys.add(key);
  }

  return posts.sort((a, b) => b.date.localeCompare(a.date));
}

export function getPost(topic: string, slug: string): Post | null {
  const posts = getAllPosts();
  return (
    posts.find((post) => post.topic === topic && post.effectiveSlug === slug) ?? null
  );
}

export function getSummary(post: PostMeta & { content?: string }): string {
  if (post.summary) {
    return post.summary;
  }
  const text = (post.content ?? "").replace(/\s+/g, " ").trim();
  return text.slice(0, 160) + (text.length > 160 ? "…" : "");
}

export function getTopics(posts: PostMeta[]): string[] {
  return [...new Set(posts.map((post) => post.topic))].sort();
}

export function getTags(posts: PostMeta[]): string[] {
  const tags = new Set<string>();
  for (const post of posts) {
    for (const tag of post.tags) {
      tags.add(tag);
    }
  }
  return [...tags].sort();
}

export function visibilityLabel(visibility: Visibility): string {
  const labels: Record<Visibility, string> = {
    public: "公开",
    private: "私密",
    unlisted: "不列出",
  };
  return labels[visibility];
}
