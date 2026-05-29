import { PostCard } from "@/components/post-card";
import { filterPosts, getAllPosts } from "@/lib/content";
import { isAuthenticated } from "@/lib/session";

export default async function LibraryPage() {
  const loggedIn = await isAuthenticated();
  const posts = filterPosts(getAllPosts(), loggedIn);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">图书馆</h1>
        <p className="text-sm text-[var(--muted)]">
          登录后可浏览全部非草稿笔记（含私密与不列出）。
        </p>
      </div>
      <div className="grid gap-4">
        {posts.map((post) => (
          <PostCard
            key={`${post.topic}/${post.effectiveSlug}`}
            post={post}
            showVisibility
          />
        ))}
      </div>
    </div>
  );
}
