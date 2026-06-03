import fs from "node:fs";
import path from "node:path";
import { getAllPosts } from "@/lib/content";
import { getTopicFromPathId } from "@/lib/topic-path";

const CONTENT_DIR = path.join(process.cwd(), "content");

const MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

export function getTopicAssetPath(
  topicParam: string,
  assetPath: string,
): string | null {
  const topic = getTopicFromPathId(topicParam);
  const normalized = path.normalize(assetPath).replace(/^(\.\.(\/|\\|$))+/, "");
  if (normalized.startsWith("..") || path.isAbsolute(normalized)) {
    return null;
  }

  const fullPath = path.join(CONTENT_DIR, topic, normalized);
  const assetsRoot = path.join(CONTENT_DIR, topic, "assets");

  if (!fullPath.startsWith(assetsRoot)) {
    return null;
  }

  if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
    return null;
  }

  return fullPath;
}

export function getAssetMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  return MIME[ext] ?? "application/octet-stream";
}

/** 专栏内是否存在非公开文章（用于资源访问控制） */
export function topicRequiresAuthForAssets(topicParam: string): boolean {
  const topic = getTopicFromPathId(topicParam);
  const topicDir = path.join(CONTENT_DIR, topic);
  if (!fs.existsSync(topicDir)) {
    return true;
  }

  const posts = getAllPosts().filter(
    (post) => post.topic === topic && !post.draft,
  );

  if (posts.length === 0) {
    return true;
  }

  return posts.every((post) => post.visibility !== "public");
}
