import Link from "next/link";
import { PostCard } from "@/components/post-card";
import {
  ALL_COLUMNS_ID,
  filterPostsByColumn,
  formatColumnLabel,
} from "@/lib/columns";
import { filterPosts, getAllPosts } from "@/lib/content";
import { buildListHref } from "@/lib/navigation";
import { isAuthenticated } from "@/lib/session";

interface HomePageProps {
  searchParams: Promise<{ column?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const { column } = await searchParams;
  const loggedIn = await isAuthenticated();
  const visiblePosts = filterPosts(getAllPosts(), loggedIn);
  const posts = filterPostsByColumn(visiblePosts, column);
  const listHref = buildListHref(column);

  const pageTitle =
    column && column !== ALL_COLUMNS_ID
      ? formatColumnLabel(column)
      : "全部文章";

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">{pageTitle}</h1>
        {!loggedIn && (
          <Link
            href="/login"
            className="shrink-0 text-sm text-[var(--accent)] hover:underline"
          >
            登录
          </Link>
        )}
      </header>

      {posts.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">这个专栏下暂无文章。</p>
      ) : (
        <div className="grid gap-5">
          {posts.map((post) => (
            <PostCard
              key={`${post.topic}/${post.effectiveSlug}`}
              post={post}
              showVisibility={loggedIn}
              backFrom={listHref}
            />
          ))}
        </div>
      )}
    </div>
  );
}
