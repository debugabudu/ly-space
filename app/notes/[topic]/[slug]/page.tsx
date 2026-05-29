import { notFound } from "next/navigation";
import { ArticleBody } from "@/components/article-body";
import { ArticleHeader } from "@/components/article-header";
import { TableOfContents } from "@/components/table-of-contents";
import { canView, getPost } from "@/lib/content";
import { isAuthenticated } from "@/lib/session";
import { renderMarkdown } from "@/lib/markdown";

interface NotePageProps {
  params: Promise<{ topic: string; slug: string }>;
}

export const dynamic = "force-dynamic";

export default async function NotePage({ params }: NotePageProps) {
  const { topic, slug } = await params;
  const post = getPost(topic, slug);

  if (!post) {
    notFound();
  }

  const loggedIn = await isAuthenticated();
  if (!canView(post, loggedIn)) {
    notFound();
  }

  const { html, headings } = await renderMarkdown(post.content);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_240px]">
      <article>
        <ArticleHeader post={post} showVisibility={loggedIn} />
        <ArticleBody html={html} />
      </article>
      <TableOfContents headings={headings} />
    </div>
  );
}
