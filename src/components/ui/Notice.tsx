"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Info, X } from "lucide-react";

const TONES = {
  success: { box: "bg-success-soft", icon: CheckCircle2, iconClass: "text-success" },
  info: { box: "bg-accent-soft", icon: Info, iconClass: "text-accent" },
} as const;

/**
 * A short message after something happened ("Applied to Rankly."). Compact, and the
 * person can close it. `clearParam` drops the query parameter that showed it, so a
 * reload doesn't bring it back.
 */
export default function Notice({
  tone = "success",
  clearParam,
  className = "",
  children,
}: {
  tone?: keyof typeof TONES;
  clearParam?: string;
  className?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(true);
  if (!open) return null;
  const { box, icon: Icon, iconClass } = TONES[tone];

  function close() {
    setOpen(false);
    if (!clearParam) return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has(clearParam)) return;
    url.searchParams.delete(clearParam);
    router.replace(`${url.pathname}${url.search}${url.hash}`, { scroll: false });
  }

  return (
    <div
      role="status"
      className={`${box} text-fg flex items-start gap-2.5 rounded-xl py-2 pr-1.5 pl-3 text-sm leading-snug ${className}`}
    >
      <Icon size={16} className={`${iconClass} mt-[3px] shrink-0`} aria-hidden />
      <p className="min-w-0 flex-1 py-0.5">{children}</p>
      <button
        type="button"
        onClick={close}
        aria-label="Dismiss"
        className="text-subtle hover:text-fg hover:bg-fg/5 grid h-7 w-7 shrink-0 place-items-center rounded-lg transition-colors"
      >
        <X size={16} aria-hidden />
      </button>
    </div>
  );
}
