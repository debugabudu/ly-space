import { LogoutButton } from "@/components/logout-button";
import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";

interface SiteHeaderProps {
  isAuthenticated: boolean;
}

export function SiteHeader({ isAuthenticated }: SiteHeaderProps) {
  return (
    <header className="border-b border-[var(--border)] bg-[var(--card)]/80 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          {SITE_NAME}
        </Link>
        <nav className="flex flex-wrap items-center gap-3 text-sm text-[var(--muted)]">
          <Link href="/" className="hover:text-[var(--foreground)]">
            首页
          </Link>
          <Link href="/topics" className="hover:text-[var(--foreground)]">
            主题
          </Link>
          <Link href="/tags" className="hover:text-[var(--foreground)]">
            标签
          </Link>
          {isAuthenticated ? (
            <>
              <Link href="/library" className="hover:text-[var(--foreground)]">
                图书馆
              </Link>
              <LogoutButton />
            </>
          ) : (
            <Link href="/login" className="hover:text-[var(--foreground)]">
              登录
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
