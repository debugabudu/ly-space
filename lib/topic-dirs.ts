import fs from "node:fs";
import path from "node:path";
import type { PostMeta } from "@/lib/types";
import { validateTopicDirectories } from "@/lib/topic-path";

const CONTENT_DIR = path.join(process.cwd(), "content");

/** 扫描 content 下的一级专栏目录（含尚无文章的文件夹） */
export function getContentTopicDirs(): string[] {
  if (!fs.existsSync(CONTENT_DIR)) {
    return [];
  }

  return fs
    .readdirSync(CONTENT_DIR, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        !entry.name.startsWith(".") &&
        entry.name !== "node_modules",
    )
    .map((entry) => entry.name.normalize("NFC"))
    .sort((a, b) => a.localeCompare(b, "zh-CN"));
}

/** 文章 topic + 磁盘上的空专栏目录 */
export function getAllTopicDirs(posts: PostMeta[]): string[] {
  const fromPosts = posts.map((post) => post.topic.normalize("NFC"));
  const fromDisk = getContentTopicDirs();
  return [...new Set([...fromPosts, ...fromDisk])].sort((a, b) =>
    a.localeCompare(b, "zh-CN"),
  );
}

export function validateContentTopics(): void {
  validateTopicDirectories(getContentTopicDirs());
}
