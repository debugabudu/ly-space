import { ALL_COLUMNS_ID, formatColumnLabel } from "@/lib/columns";
import { getTopicPathId } from "@/lib/topic-path";

/** 列表页路径（用于文章页返回） */
export function buildListHref(column?: string | null): string {
  if (!column || column === ALL_COLUMNS_ID) {
    return "/";
  }
  const columnParam =
    column === ALL_COLUMNS_ID ? column : getTopicPathId(column);
  return `/?column=${encodeURIComponent(columnParam)}`;
}

export function buildNoteHref(
  topic: string,
  slug: string,
  from?: string,
): string {
  const base = `/notes/${encodeURIComponent(getTopicPathId(topic))}/${encodeURIComponent(slug)}`;
  if (!from) {
    return base;
  }
  return `${base}?from=${encodeURIComponent(from)}`;
}

/** 防止 open redirect：仅允许站内相对路径 */
export function sanitizeFrom(from: string | undefined): string {
  if (!from || !from.startsWith("/") || from.startsWith("//")) {
    return "/";
  }
  return from;
}

export function getBackLabel(from: string): string {
  const safe = sanitizeFrom(from);
  if (safe === "/") {
    return "返回全部文章";
  }

  try {
    const url = new URL(safe, "http://local");
    const column = url.searchParams.get("column");
    if (column) {
      return `返回${formatColumnLabel(column)}`;
    }
  } catch {
    // ignore
  }

  return "返回列表";
}
