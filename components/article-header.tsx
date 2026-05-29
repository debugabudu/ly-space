import type { PostMeta } from "@/lib/types";
import { visibilityLabel } from "@/lib/content";

interface ArticleHeaderProps {
  post: PostMeta;
  showVisibility?: boolean;
}

export function ArticleHeader({ post, showVisibility = false }: ArticleHeaderProps) {
  return (
    <header className="mb-8 border-b border-[var(--border)] pb-6">
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-[var(--muted)]">
        <time dateTime={post.date}>{post.date}</time>
        <span>·</span>
        <span>{post.topic}</span>
        {showVisibility && (
          <>
            <span>·</span>
            <span>{visibilityLabel(post.visibility)}</span>
          </>
        )}
      </div>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{post.title}</h1>
      {post.tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {post.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-[var(--card)] px-2 py-0.5 text-xs text-[var(--muted)]"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}
    </header>
  );
}
