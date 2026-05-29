import Link from "next/link";
import type { PostMeta } from "@/lib/types";
import { getSummary, visibilityLabel } from "@/lib/content";

interface PostCardProps {
  post: PostMeta & { content?: string };
  showVisibility?: boolean;
}

export function PostCard({ post, showVisibility = false }: PostCardProps) {
  const href = `/notes/${post.topic}/${post.effectiveSlug}`;

  return (
    <article className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 transition hover:border-[var(--accent)]/40">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
        <span>{post.date}</span>
        <span>·</span>
        <Link href={`/topics/${post.topic}`} className="hover:text-[var(--accent)]">
          {post.topic}
        </Link>
        {showVisibility && (
          <>
            <span>·</span>
            <span>{visibilityLabel(post.visibility)}</span>
          </>
        )}
      </div>
      <h2 className="text-lg font-semibold">
        <Link href={href} className="hover:text-[var(--accent)]">
          {post.title}
        </Link>
      </h2>
      <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
        {getSummary(post)}
      </p>
      {post.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {post.tags.map((tag) => (
            <Link
              key={tag}
              href={`/tags/${encodeURIComponent(tag)}`}
              className="rounded-full bg-[var(--background)] px-2 py-0.5 text-xs text-[var(--muted)] hover:text-[var(--accent)]"
            >
              #{tag}
            </Link>
          ))}
        </div>
      )}
    </article>
  );
}
