import { PostCard } from "@/components/post-card";
import { filterPosts, getAllPosts } from "@/lib/content";
import Link from "next/link";

export default async function HomePage() {
  const posts = filterPosts(
    getAllPosts().filter((post) => post.visibility === "public"),
    false,
  ).slice(0, 10);

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h1 className="text-3xl font-bold tracking-tight">学习笔记</h1>
        <p className="max-w-2xl text-[var(--muted)]">
          公开文章与主题索引。登录后可阅读全部私密笔记。
        </p>
        <Link
          href="/login"
          className="inline-flex text-sm text-[var(--accent)] hover:underline"
        >
          登录查看图书馆 →
        </Link>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">最近公开</h2>
        {posts.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">暂无公开文章。</p>
        ) : (
          <div className="grid gap-4">
            {posts.map((post) => (
              <PostCard key={`${post.topic}/${post.effectiveSlug}`} post={post} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
