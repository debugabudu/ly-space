interface ArticleBodyProps {
  html: string;
}

export function ArticleBody({ html }: ArticleBodyProps) {
  return (
    <div
      className="prose prose-stone max-w-none dark:prose-invert prose-headings:scroll-mt-24 prose-pre:p-0 prose-pre:bg-transparent"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
