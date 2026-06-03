import path from "node:path";
import { getAllPosts, validateFrontmatter } from "@/lib/content";
import { validateContentTopics } from "@/lib/topic-dirs";
import matter from "gray-matter";
import fs from "node:fs";

const CONTENT_DIR = path.join(process.cwd(), "content");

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

function main(): void {
  const files = walkMarkdownFiles(CONTENT_DIR);
  let hasError = false;

  for (const filePath of files) {
    try {
      const raw = fs.readFileSync(filePath, "utf8");
      const { data } = matter(raw);
      validateFrontmatter(data as Record<string, unknown>, filePath);
    } catch (error) {
      hasError = true;
      const message = error instanceof Error ? error.message : String(error);
      console.error(message);
    }
  }

  try {
    validateContentTopics();
    getAllPosts();
  } catch (error) {
    hasError = true;
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
  }

  if (hasError) {
    process.exit(1);
  }

  console.log(`content:check passed (${files.length} files)`);
}

main();
