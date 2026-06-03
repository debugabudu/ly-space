import type { PostMeta } from "@/lib/types";
import { formatColumnLabel } from "@/lib/columns";
import { visibilityLabel } from "@/lib/content";

interface ArticleHeaderProps {
  post: PostMeta;
  showVisibility?: boolean;
}

export function ArticleHeader({ post, showVisibility = false }: ArticleHeaderProps) {
  return (
    <header className="mb-10 border-b border-[var(--border)] pb-8">
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-[var(--muted)]">
        <time dateTime={post.date}>{post.date}</time>
        <span>·</span>
        <span>{formatColumnLabel(post.topic)}</span>
        {showVisibility && (
          <>
            <span>·</span>
            <span>{visibilityLabel(post.visibility)}</span>
          </>
        )}
      </div>
      <h1 className="min-w-0 max-w-full text-3xl font-bold tracking-tight break-words text-balance sm:text-4xl">
        {post.title}
      </h1>
    </header>
  );
}
