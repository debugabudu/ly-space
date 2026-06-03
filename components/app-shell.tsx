import { Suspense } from "react";
import { ColumnSidebar } from "@/components/column-sidebar";
import { buildColumnItems, toSidebarPosts } from "@/lib/columns";
import { getContentTopicDirs } from "@/lib/topic-dirs";
import { filterPosts, getAllPosts } from "@/lib/content";
import { isAuthenticated } from "@/lib/session";

interface AppShellProps {
  children: React.ReactNode;
}

function SidebarFallback() {
  return (
    <aside className="hidden h-dvh w-72 shrink-0 border-r border-[var(--border)] bg-[var(--card)] md:block" />
  );
}

export async function AppShell({ children }: AppShellProps) {
  const loggedIn = await isAuthenticated();
  const visiblePosts = filterPosts(getAllPosts(), loggedIn);
  const columns = buildColumnItems(visiblePosts, getContentTopicDirs());
  const sidebarPosts = toSidebarPosts(visiblePosts);

  return (
    <div className="flex h-dvh overflow-hidden">
      <Suspense fallback={<SidebarFallback />}>
        <ColumnSidebar
          columns={columns}
          posts={sidebarPosts}
          isAuthenticated={loggedIn}
        />
      </Suspense>
      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden px-5 py-8 pt-16 md:px-7 md:py-10 md:pt-10 lg:px-9 xl:px-10">
        <div
          id="main-scroll"
          className="main-scroll-area flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto"
        >
          {children}
        </div>
      </main>
    </div>
  );
}
