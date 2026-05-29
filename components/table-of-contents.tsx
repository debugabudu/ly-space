"use client";

import { useState } from "react";

interface Heading {
  id: string;
  text: string;
  level: number;
}

interface TableOfContentsProps {
  headings: Heading[];
}

export function TableOfContents({ headings }: TableOfContentsProps) {
  const [open, setOpen] = useState(false);

  if (headings.length === 0) {
    return null;
  }

  return (
    <>
      <aside className="hidden lg:block">
        <nav className="sticky top-24 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 text-sm">
          <p className="mb-3 font-medium">目录</p>
          <ul className="space-y-2 text-[var(--muted)]">
            {headings.map((heading) => (
              <li
                key={heading.id}
                style={{ paddingLeft: `${(heading.level - 2) * 12}px` }}
              >
                <a href={`#${heading.id}`} className="hover:text-[var(--accent)]">
                  {heading.text}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="mb-4 w-full rounded-lg border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-left text-sm"
        >
          {open ? "收起目录" : "展开目录"}
        </button>
        {open && (
          <nav className="mb-6 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 text-sm">
            <ul className="space-y-2 text-[var(--muted)]">
              {headings.map((heading) => (
                <li
                  key={heading.id}
                  style={{ paddingLeft: `${(heading.level - 2) * 12}px` }}
                >
                  <a href={`#${heading.id}`} className="hover:text-[var(--accent)]">
                    {heading.text}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </>
  );
}
