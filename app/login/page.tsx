import { LoginForm } from "@/components/login-form";
import { isAuthenticated } from "@/lib/session";
import Link from "next/link";
import { redirect } from "next/navigation";

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const next = params.next ?? "/";

  if (await isAuthenticated()) {
    redirect(next.startsWith("/") ? next : "/");
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6 rounded-2xl bg-[var(--card)] p-8 shadow-[var(--shadow-card)]">
        <div className="space-y-2">
          <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--accent)]">
            ← 返回知识库
          </Link>
          <h1 className="text-2xl font-bold">登录</h1>
          <p className="text-sm leading-6 text-[var(--muted)]">
            输入站点口令后，可阅读私密文章。登录状态保留 90 天。
          </p>
        </div>
        <LoginForm nextPath={next} />
      </div>
    </div>
  );
}
