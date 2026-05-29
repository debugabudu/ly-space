export type Visibility = "private" | "public" | "unlisted";

export interface PostMeta {
  title: string;
  date: string;
  visibility: Visibility;
  tags: string[];
  summary?: string;
  slug?: string;
  draft: boolean;
  topic: string;
  /** Filename without extension */
  fileSlug: string;
  /** Resolved URL slug: frontmatter slug ?? fileSlug */
  effectiveSlug: string;
  filePath: string;
}

export interface Post extends PostMeta {
  content: string;
}

export interface SessionData {
  isLoggedIn: boolean;
}
