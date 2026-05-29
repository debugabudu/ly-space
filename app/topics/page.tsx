import Link from "next/link";
import { filterPosts, getAllPosts, getTopics } from "@/lib/content";
import { isAuthenticated } from "@/lib/session";

export default async function TopicsPage() {
  const loggedIn = await isAuthenticated();
  const visible = filterPosts(getAllPosts(), loggedIn);
  const topics = getTopics(visible);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">主题</h1>
      <ul className="grid gap-3 sm:grid-cols-2">
        {topics.map((topic) => {
          const count = visible.filter((post) => post.topic === topic).length;
          return (
            <li key={topic}>
              <Link
                href={`/topics/${topic}`}
                className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 hover:border-[var(--accent)]/40"
              >
                <span className="font-medium">{topic}</span>
                <span className="text-sm text-[var(--muted)]">{count} 篇</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
