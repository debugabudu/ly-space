import { notFound } from "next/navigation";
import { PostCard } from "@/components/post-card";
import { filterPosts, getAllPosts } from "@/lib/content";
import { isAuthenticated } from "@/lib/session";

interface TopicPageProps {
  params: Promise<{ topic: string }>;
}

export default async function TopicPage({ params }: TopicPageProps) {
  const { topic } = await params;
  const loggedIn = await isAuthenticated();
  const posts = filterPosts(
    getAllPosts().filter((post) => post.topic === topic),
    loggedIn,
  );

  if (posts.length === 0) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">主题：{topic}</h1>
      <div className="grid gap-4">
        {posts.map((post) => (
          <PostCard key={`${post.topic}/${post.effectiveSlug}`} post={post} />
        ))}
      </div>
    </div>
  );
}
