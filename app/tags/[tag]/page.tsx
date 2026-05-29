import { notFound } from "next/navigation";
import { PostCard } from "@/components/post-card";
import { filterPosts, getAllPosts } from "@/lib/content";
import { isAuthenticated } from "@/lib/session";

interface TagPageProps {
  params: Promise<{ tag: string }>;
}

export default async function TagPage({ params }: TagPageProps) {
  const { tag } = await params;
  const decodedTag = decodeURIComponent(tag);
  const loggedIn = await isAuthenticated();
  const posts = filterPosts(
    getAllPosts().filter((post) => post.tags.includes(decodedTag)),
    loggedIn,
  );

  if (posts.length === 0) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">#{decodedTag}</h1>
      <div className="grid gap-4">
        {posts.map((post) => (
          <PostCard key={`${post.topic}/${post.effectiveSlug}`} post={post} />
        ))}
      </div>
    </div>
  );
}
