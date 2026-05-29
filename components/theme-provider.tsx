"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";

function getInitialTheme(): Theme {
  if (typeof window === "undefined") {
    return "light";
  }
  const stored = window.localStorage.getItem("theme");
  if (stored === "light" || stored === "dark") {
    return stored;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const initial = getInitialTheme();
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
    window.localStorage.setItem("theme", next);
  };

  return (
    <div data-theme-ready={mounted ? "true" : "false"}>
      <div className="fixed bottom-4 right-4 z-50">
        <button
          type="button"
          onClick={toggleTheme}
          className="rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm shadow-sm transition hover:opacity-80"
          aria-label="切换主题"
        >
          {theme === "dark" ? "浅色" : "深色"}
        </button>
      </div>
      {children}
    </div>
  );
}
