import Link from "next/link";
import type { PostMeta } from "@/lib/types";
import { formatColumnLabel } from "@/lib/columns";
import { getSummary, visibilityLabel } from "@/lib/content";
import { buildNoteHref } from "@/lib/navigation";

interface PostCardProps {
  post: PostMeta & { content?: string };
  showVisibility?: boolean;
  backFrom?: string;
}

export function PostCard({
  post,
  showVisibility = false,
  backFrom = "/",
}: PostCardProps) {
  const href = buildNoteHref(post.topic, post.effectiveSlug, backFrom);

  return (
    <article className="rounded-2xl bg-[var(--card)] p-7 shadow-[var(--shadow-card)] transition hover:shadow-[var(--shadow-card-hover)]">
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
        <time dateTime={post.date}>{post.date}</time>
        <span>·</span>
        <Link
          href={`/?column=${encodeURIComponent(post.topic)}`}
          className="hover:text-[var(--accent)]"
        >
          {formatColumnLabel(post.topic)}
        </Link>
        {showVisibility && (
          <>
            <span>·</span>
            <span>{visibilityLabel(post.visibility)}</span>
          </>
        )}
      </div>
      <h2 className="text-xl font-semibold leading-snug">
        <Link href={href} className="hover:text-[var(--accent)]">
          {post.title}
        </Link>
      </h2>
      <p className="mt-3 text-sm leading-7 text-[var(--muted)]">
        {getSummary(post)}
      </p>
    </article>
  );
}
