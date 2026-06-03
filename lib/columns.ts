import type { PostMeta } from "@/lib/types";
import {
  formatTopicLabel,
  getTopicFromPathId,
  getTopicPathId,
} from "@/lib/topic-path";

export const ALL_COLUMNS_ID = "__all__";

export interface ColumnItem {
  id: string;
  label: string;
  count: number;
}

/** 侧边栏用的轻量文章节点 */
export interface SidebarPost {
  topic: string;
  slug: string;
  title: string;
  date: string;
}

export function toSidebarPosts(posts: PostMeta[]): SidebarPost[] {
  return posts.map((post) => ({
    topic: post.topic,
    slug: post.effectiveSlug,
    title: post.title,
    date: post.date,
  }));
}

/** 将 URL 专栏 id 或目录名转为侧栏显示名 */
export function formatColumnLabel(columnId: string): string {
  if (columnId === ALL_COLUMNS_ID) {
    return "全部文章";
  }
  return formatTopicLabel(columnId);
}

export function buildColumnItems(
  posts: PostMeta[],
  topicDirs: string[] = [],
): ColumnItem[] {
  const topics = [
    ...new Set([
      ...posts.map((post) => post.topic.normalize("NFC")),
      ...topicDirs.map((dir) => dir.normalize("NFC")),
    ]),
  ].sort((a, b) => a.localeCompare(b, "zh-CN"));

  return [
    {
      id: ALL_COLUMNS_ID,
      label: "全部文章",
      count: posts.length,
    },
    ...topics.map((topic) => ({
      id: getTopicPathId(topic),
      label: formatColumnLabel(getTopicPathId(topic)),
      count: posts.filter((post) => post.topic === topic).length,
    })),
  ];
}

export function filterPostsByColumn<T extends PostMeta>(
  posts: T[],
  columnId: string | null | undefined,
): T[] {
  if (!columnId || columnId === ALL_COLUMNS_ID) {
    return posts;
  }
  const topicDir = getTopicFromPathId(columnId);
  return posts.filter((post) => post.topic === topicDir);
}

export function postsForColumn(
  posts: SidebarPost[],
  columnId: string,
): SidebarPost[] {
  const topicDir = getTopicFromPathId(columnId);
  return posts
    .filter((post) => post.topic === topicDir)
    .sort((a, b) => b.date.localeCompare(a.date));
}
