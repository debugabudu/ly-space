import Link from "next/link";
import { getBackLabel, sanitizeFrom } from "@/lib/navigation";

interface BackToListProps {
  from?: string;
}

export function BackToList({ from }: BackToListProps) {
  const href = sanitizeFrom(from);

  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 text-sm text-[var(--muted)] transition hover:text-[var(--accent)]"
    >
      <span aria-hidden>←</span>
      {getBackLabel(href)}
    </Link>
  );
}
