import Link from "next/link";
import { filterPosts, getAllPosts, getTags } from "@/lib/content";
import { isAuthenticated } from "@/lib/session";

export default async function TagsPage() {
  const loggedIn = await isAuthenticated();
  const visible = filterPosts(getAllPosts(), loggedIn);
  const tags = getTags(visible);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">标签</h1>
      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => {
          const count = visible.filter((post) => post.tags.includes(tag)).length;
          return (
            <Link
              key={tag}
              href={`/tags/${encodeURIComponent(tag)}`}
              className="rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1 text-sm hover:border-[var(--accent)]/40"
            >
              #{tag}
              <span className="ml-1 text-[var(--muted)]">({count})</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
