"use client";

import type { ReactNode } from "react";
import { TableOfContents } from "@/components/table-of-contents";

export const ARTICLE_SCROLL_ID = "article-scroll";

interface NoteArticleLayoutProps {
  headings: Array<{ id: string; text: string; level: number }>;
  header: ReactNode;
  children: ReactNode;
}

export function NoteArticleLayout({
  headings,
  header,
  children,
}: NoteArticleLayoutProps) {
  return (
    <div className="flex min-h-full flex-1 flex-col lg:min-h-0 lg:overflow-hidden">
      <div className="shrink-0">{header}</div>
      <div className="flex flex-1 flex-col gap-y-8 lg:min-h-0 lg:flex-row lg:items-stretch lg:gap-x-6 xl:gap-x-8">
        <div
          id={ARTICLE_SCROLL_ID}
          className="article-scroll-area min-w-0 max-w-full lg:flex-1 lg:overflow-x-hidden lg:overflow-y-auto lg:overscroll-contain lg:pr-5 xl:pr-6"
        >
          {children}
        </div>
        <TableOfContents
          headings={headings}
          scrollContainerId={ARTICLE_SCROLL_ID}
        />
      </div>
    </div>
  );
}
