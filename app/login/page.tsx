import { LoginForm } from "@/components/login-form";
import { isAuthenticated } from "@/lib/session";
import { redirect } from "next/navigation";

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const next = params.next ?? "/library";

  if (await isAuthenticated()) {
    redirect(next.startsWith("/") ? next : "/library");
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">登录</h1>
        <p className="text-sm text-[var(--muted)]">
          输入站点口令以访问私密笔记。Session 有效期 90 天。
        </p>
      </div>
      <LoginForm nextPath={next} />
    </div>
  );
}
