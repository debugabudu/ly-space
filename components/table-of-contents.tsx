"use client";

import { useEffect, useRef, useState } from "react";

interface Heading {
  id: string;
  text: string;
  level: number;
}

interface TableOfContentsProps {
  headings: Heading[];
  /** 正文滚动容器 id；大屏下监听该容器，小屏回退到主内容区滚动 */
  scrollContainerId?: string;
}

const SCROLL_OFFSET = 96;

function tocIndent(level: number): number {
  return Math.max(0, level - 1) * 12;
}

function getScrollRoot(scrollContainerId?: string): HTMLElement | Window {
  if (typeof window === "undefined") {
    return window;
  }
  if (scrollContainerId && window.matchMedia("(min-width: 1024px)").matches) {
    const element = document.getElementById(scrollContainerId);
    if (element) {
      return element;
    }
  }
  const mainScroll = document.getElementById("main-scroll");
  return mainScroll ?? window;
}

function headingScrollOffset(
  element: HTMLElement,
  scrollRoot: HTMLElement | Window,
): number {
  if (scrollRoot instanceof Window) {
    return element.getBoundingClientRect().top + window.scrollY;
  }
  const rootRect = scrollRoot.getBoundingClientRect();
  return (
    element.getBoundingClientRect().top - rootRect.top + scrollRoot.scrollTop
  );
}

function resolveActiveHeading(
  headings: Heading[],
  scrollRoot: HTMLElement | Window,
): string | null {
  if (headings.length === 0) {
    return null;
  }

  const scrollPos =
    scrollRoot instanceof Window ? window.scrollY : scrollRoot.scrollTop;

  let active = headings[0].id;

  for (const heading of headings) {
    const element = document.getElementById(heading.id);
    if (!element) {
      continue;
    }
    const offset = headingScrollOffset(element, scrollRoot);
    if (offset <= scrollPos + SCROLL_OFFSET) {
      active = heading.id;
    }
  }

  return active;
}

export function TableOfContents({
  headings,
  scrollContainerId,
}: TableOfContentsProps) {
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (headings.length === 0) {
      return;
    }

    const scrollRoot = getScrollRoot(scrollContainerId);
    const headingElements = headings
      .map((heading) => document.getElementById(heading.id))
      .filter((element): element is HTMLElement => element !== null);

    if (headingElements.length === 0) {
      return;
    }

    const updateFromScroll = () => {
      setActiveId(resolveActiveHeading(headings, scrollRoot));
    };

    const observerRoot =
      scrollRoot instanceof HTMLElement ? scrollRoot : null;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length === 0) {
          updateFromScroll();
          return;
        }
        const topmost = visible.reduce((best, entry) =>
          entry.boundingClientRect.top < best.boundingClientRect.top
            ? entry
            : best,
        );
        setActiveId(topmost.target.id);
      },
      {
        root: observerRoot,
        rootMargin: "-12% 0px -70% 0px",
        threshold: [0, 0.1, 1],
      },
    );

    headingElements.forEach((element) => observer.observe(element));
    updateFromScroll();

    const target = scrollRoot instanceof Window ? window : scrollRoot;
    target.addEventListener("scroll", updateFromScroll, { passive: true });
    window.addEventListener("resize", updateFromScroll, { passive: true });

    return () => {
      observer.disconnect();
      target.removeEventListener("scroll", updateFromScroll);
      window.removeEventListener("resize", updateFromScroll);
    };
  }, [headings, scrollContainerId]);

  useEffect(() => {
    if (!activeId || !navRef.current) {
      return;
    }
    const activeLink = navRef.current.querySelector<HTMLElement>(
      `[data-toc-id="${activeId}"]`,
    );
    activeLink?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeId]);

  if (headings.length === 0) {
    return null;
  }

  const list = (
    <ul className="space-y-2 text-[var(--muted)]">
      {headings.map((heading) => {
        const isActive = heading.id === activeId;
        return (
          <li
            key={heading.id}
            style={{ paddingLeft: `${tocIndent(heading.level)}px` }}
            className={
              heading.level === 1 && !isActive
                ? "font-medium text-[var(--foreground)]"
                : ""
            }
          >
            <a
              href={`#${heading.id}`}
              data-toc-id={heading.id}
              className={
                isActive
                  ? "font-medium text-[var(--accent)]"
                  : "hover:text-[var(--accent)]"
              }
              aria-current={isActive ? "location" : undefined}
              onClick={(event) => {
                const root = getScrollRoot(scrollContainerId);
                if (root instanceof HTMLElement) {
                  event.preventDefault();
                  const target = document.getElementById(heading.id);
                  if (target) {
                    const rootRect = root.getBoundingClientRect();
                    const targetRect = target.getBoundingClientRect();
                    root.scrollTop +=
                      targetRect.top - rootRect.top - SCROLL_OFFSET;
                    history.replaceState(null, "", `#${heading.id}`);
                  }
                }
              }}
            >
              {heading.text}
            </a>
          </li>
        );
      })}
    </ul>
  );

  const navInner = (
    <>
      <p className="mb-3 font-medium">目录</p>
      {list}
    </>
  );

  return (
    <>
      <aside className="hidden w-[13.5rem] shrink-0 lg:flex lg:flex-col xl:w-[15rem]">
        <nav
          ref={navRef}
          className="flex max-h-full min-h-0 flex-col overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 text-sm shadow-[var(--shadow-card)] lg:sticky lg:top-0 lg:max-h-[calc(100dvh-7rem)]"
        >
          {navInner}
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
            {navInner}
          </nav>
        )}
      </div>
    </>
  );
}
