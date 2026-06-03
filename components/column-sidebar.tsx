"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { LogoutButton } from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-provider";
import {
  ALL_COLUMNS_ID,
  type ColumnItem,
  postsForColumn,
  type SidebarPost,
} from "@/lib/columns";
import { buildListHref, buildNoteHref } from "@/lib/navigation";
import { SITE_NAME } from "@/lib/constants";
import { getTopicFromPathId, getTopicPathId } from "@/lib/topic-path";

interface ColumnSidebarProps {
  columns: ColumnItem[];
  posts: SidebarPost[];
  isAuthenticated: boolean;
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden
      className={`h-4 w-4 shrink-0 text-[var(--muted)] transition-transform ${open ? "rotate-90" : ""}`}
    >
      <path
        d="M6 4l4 4-4 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ColumnSidebar({
  columns,
  posts,
  isAuthenticated,
}: ColumnSidebarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [columnsOpen, setColumnsOpen] = useState(true);
  const [expandedColumns, setExpandedColumns] = useState<Set<string>>(
    () => new Set(),
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeColumnId = useMemo(() => {
    const match = pathname.match(/^\/notes\/([^/]+)/);
    if (match) {
      return getTopicPathId(getTopicFromPathId(match[1]));
    }
    const column = searchParams.get("column");
    if (column) {
      return getTopicPathId(getTopicFromPathId(column));
    }
    return ALL_COLUMNS_ID;
  }, [pathname, searchParams]);

  const activeArticleKey = useMemo(() => {
    const match = pathname.match(/^\/notes\/([^/]+)\/([^/]+)/);
    if (!match) {
      return null;
    }
    const topicDir = getTopicFromPathId(match[1]);
    return `${topicDir}/${decodeURIComponent(match[2])}`;
  }, [pathname]);

  const columnItems = columns.filter((item) => item.id !== ALL_COLUMNS_ID);

  useEffect(() => {
    if (activeColumnId && activeColumnId !== ALL_COLUMNS_ID) {
      setExpandedColumns((prev) => new Set(prev).add(activeColumnId));
    }
  }, [activeColumnId]);

  useEffect(() => {
    if (activeArticleKey) {
      const topicPathId = getTopicPathId(activeArticleKey.split("/")[0] ?? "");
      setExpandedColumns((prev) => new Set(prev).add(topicPathId));
    }
  }, [activeArticleKey]);

  function navigateToColumn(columnId: string) {
    setMobileOpen(false);
    router.push(buildListHref(columnId === ALL_COLUMNS_ID ? null : columnId));
  }

  function toggleColumnExpand(columnId: string) {
    setExpandedColumns((prev) => {
      const next = new Set(prev);
      if (next.has(columnId)) {
        next.delete(columnId);
      } else {
        next.add(columnId);
      }
      return next;
    });
  }

  function renderAllArticlesItem() {
    const item =
      columns.find((col) => col.id === ALL_COLUMNS_ID) ?? {
        id: ALL_COLUMNS_ID,
        label: "全部文章",
        count: 0,
      };
    const isActive =
      activeColumnId === ALL_COLUMNS_ID && pathname === "/" && !activeArticleKey;

    return (
      <button
        type="button"
        onClick={() => navigateToColumn(ALL_COLUMNS_ID)}
        className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-base transition ${
          isActive
            ? "bg-[var(--accent-soft)] font-medium text-[var(--accent)]"
            : "text-[var(--foreground)] hover:bg-[var(--background)]"
        }`}
      >
        <span className="truncate">{item.label}</span>
        <span className="ml-2 shrink-0 text-sm text-[var(--muted)]">
          {item.count}
        </span>
      </button>
    );
  }

  function renderColumnItem(item: ColumnItem) {
    const isExpanded = expandedColumns.has(item.id);
    const isColumnActive =
      activeColumnId === item.id && pathname === "/" && !activeArticleKey;
    const columnPosts = postsForColumn(posts, item.id);
    const listHref = buildListHref(item.id);

    return (
      <div key={item.id}>
        <div
          className={`flex items-center rounded-lg text-base transition ${
            isColumnActive
              ? "bg-[var(--accent-soft)] text-[var(--accent)]"
              : "text-[var(--foreground)] hover:bg-[var(--background)]"
          }`}
        >
          <button
            type="button"
            aria-label={isExpanded ? "收起文章列表" : "展开文章列表"}
            onClick={() => toggleColumnExpand(item.id)}
            className="shrink-0 rounded-lg p-2 pl-3 hover:text-[var(--accent)]"
          >
            <Chevron open={isExpanded} />
          </button>
          <button
            type="button"
            onClick={() => navigateToColumn(item.id)}
            className={`flex min-w-0 flex-1 items-center justify-between py-2.5 pr-3 text-left ${
              isColumnActive ? "font-medium" : ""
            }`}
          >
            <span className="truncate">{item.label}</span>
            <span className="ml-2 shrink-0 text-sm text-[var(--muted)]">
              {item.count}
            </span>
          </button>
        </div>

        {isExpanded && (
          <ul className="mt-0.5 space-y-0.5 pb-1 pl-4">
            {columnPosts.map((post) => {
              const key = `${post.topic}/${post.slug}`;
              const isArticleActive = activeArticleKey === key;

              return (
                <li key={key}>
                  <Link
                    href={buildNoteHref(post.topic, post.slug, listHref)}
                    onClick={() => setMobileOpen(false)}
                    className={`block truncate rounded-lg py-2 pl-6 pr-3 text-[0.9375rem] leading-snug transition ${
                      isArticleActive
                        ? "bg-[var(--accent-soft)] font-medium text-[var(--accent)]"
                        : "text-[var(--foreground)]/80 hover:bg-[var(--background)] hover:text-[var(--foreground)]"
                    }`}
                    title={post.title}
                  >
                    {post.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="border-b border-[var(--border)] px-4 py-5">
        <Link
          href="/"
          className="text-lg font-semibold tracking-tight text-[var(--foreground)]"
          onClick={() => setMobileOpen(false)}
        >
          {SITE_NAME}
        </Link>
        <p className="mt-1 text-xs text-[var(--muted)]">个人知识库</p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <div className="space-y-1">
          {renderAllArticlesItem()}

          <div className="pt-2">
            <button
              type="button"
              onClick={() => setColumnsOpen((open) => !open)}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-base font-medium text-[var(--muted)] hover:bg-[var(--background)] hover:text-[var(--foreground)]"
            >
              <Chevron open={columnsOpen} />
              <span>专栏</span>
            </button>

            {columnsOpen && (
              <div className="mt-1 space-y-0.5 pl-2">
                {columnItems.length === 0 ? (
                  <p className="px-3 py-2 text-sm text-[var(--muted)]">
                    暂无专栏
                  </p>
                ) : (
                  columnItems.map((item) => renderColumnItem(item))
                )}
              </div>
            )}
          </div>
        </div>
      </nav>

      <div className="space-y-1 border-t border-[var(--border)] px-3 py-4">
        <ThemeToggle className="w-full text-left" />
        {isAuthenticated ? (
          <LogoutButton className="w-full rounded-lg px-3 py-2.5 text-left text-base text-[var(--muted)] hover:bg-[var(--background)] hover:text-[var(--foreground)]" />
        ) : (
          <Link
            href="/login"
            className="block rounded-lg px-3 py-2.5 text-base text-[var(--muted)] hover:bg-[var(--background)] hover:text-[var(--foreground)]"
          >
            登录
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <>
      <button
        type="button"
        className="fixed left-4 top-4 z-40 rounded-lg bg-[var(--card)] px-3 py-2 text-sm shadow-[var(--shadow-card)] md:hidden"
        onClick={() => setMobileOpen(true)}
        aria-label="打开目录"
      >
        目录
      </button>

      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/30 md:hidden"
          aria-label="关闭目录"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-72 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--card)] transition-transform md:static md:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  );
}
