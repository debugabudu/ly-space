/**
 * 专栏目录名（content 下文件夹）↔ URL 路径用的英文 id
 *
 * 新增中文专栏时：在此表补一行 pathId（小写英文+连字符），并同步 label。
 * 运行 `pnpm content:check` 会校验未登记的中文目录。
 */

export interface TopicRouteConfig {
  pathId: string;
  label: string;
}

/** content/<目录名> → URL 与侧栏展示 */
export const TOPIC_ROUTE_REGISTRY: Record<string, TopicRouteConfig> = {
  AI: { pathId: "ai", label: "AI" },
  未分类: { pathId: "uncategorized", label: "未分类" },
  面试八股: { pathId: "interview-bagu", label: "面试八股" },
  项目: { pathId: "projects", label: "项目" },
};

const TOPIC_PATH_ID_TO_DIR = Object.fromEntries(
  Object.entries(TOPIC_ROUTE_REGISTRY).map(([dir, config]) => [
    config.pathId,
    dir,
  ]),
) as Record<string, string>;

export function decodeRouteSegment(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function hasNonAsciiTopicName(name: string): boolean {
  return /[^\u0000-\u007F]/.test(name);
}

export function isTopicPathMapped(topicDir: string): boolean {
  return topicDir in TOPIC_ROUTE_REGISTRY;
}

/** 生成文章/资源 URL 中的专栏段 */
export function getTopicPathId(topicDir: string): string {
  const config = TOPIC_ROUTE_REGISTRY[topicDir];
  if (config) {
    return config.pathId;
  }
  return topicDir;
}

/** 将路由中的专栏段还原为 content 目录名 */
export function getTopicFromPathId(pathId: string): string {
  const decoded = decodeRouteSegment(pathId);
  const key = decoded.toLowerCase();

  if (TOPIC_PATH_ID_TO_DIR[decoded]) {
    return TOPIC_PATH_ID_TO_DIR[decoded];
  }
  if (TOPIC_PATH_ID_TO_DIR[key]) {
    return TOPIC_PATH_ID_TO_DIR[key];
  }

  return decoded;
}

/** 侧栏/列表展示的专栏名 */
export function formatTopicLabel(columnOrPathId: string): string {
  const topicDir = getTopicFromPathId(columnOrPathId);
  return TOPIC_ROUTE_REGISTRY[topicDir]?.label ?? topicDir;
}

/** 校验 content 下所有专栏目录均已登记（中文目录必须配置 pathId） */
export function validateTopicDirectories(topicDirs: string[]): void {
  for (const dir of topicDirs) {
    if (hasNonAsciiTopicName(dir) && !isTopicPathMapped(dir)) {
      throw new Error(
        `content/${dir}: 中文专栏目录未在 lib/topic-path.ts 的 TOPIC_ROUTE_REGISTRY 中登记，请补充 pathId 与 label`,
      );
    }
  }
}
