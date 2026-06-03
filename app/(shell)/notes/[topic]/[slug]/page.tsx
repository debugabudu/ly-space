import { notFound } from "next/navigation";
import { ArticleBody } from "@/components/article-body";
import { ImageLightbox } from "@/components/image-lightbox";
import { ArticleHeader } from "@/components/article-header";
import { BackToList } from "@/components/back-to-list";
import { NoteArticleLayout } from "@/components/note-article-layout";
import { canView, getPost } from "@/lib/content";
import { isAuthenticated } from "@/lib/session";
import { renderMarkdown } from "@/lib/markdown";

interface NotePageProps {
  params: Promise<{ topic: string; slug: string }>;
  searchParams: Promise<{ from?: string }>;
}

export const dynamic = "force-dynamic";

export default async function NotePage({ params, searchParams }: NotePageProps) {
  const { topic, slug } = await params;
  const { from } = await searchParams;
  const post = getPost(topic, slug);

  if (!post) {
    notFound();
  }

  const loggedIn = await isAuthenticated();
  if (!canView(post, loggedIn)) {
    notFound();
  }

  const { html, headings } = await renderMarkdown(post.content, {
    topic: post.topic,
  });

  return (
    <>
      <NoteArticleLayout
        headings={headings}
        header={<BackToList from={from} />}
      >
        <article className="min-w-0 max-w-full space-y-6 pb-8">
          <ArticleHeader post={post} showVisibility={loggedIn} />
          <ArticleBody html={html} />
        </article>
      </NoteArticleLayout>
      <ImageLightbox />
    </>
  );
}
