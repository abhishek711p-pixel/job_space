"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

type NavigationLike = { canGoBack?: boolean };

/**
 * True only when the previous history entry is a page of this app.
 * The Navigation API lists same origin entries only, so a visitor who
 * arrived from Google, WhatsApp or a fresh tab gets false here.
 */
function canGoBackInApp(): boolean {
  const nav = (window as unknown as { navigation?: NavigationLike }).navigation;
  if (typeof nav?.canGoBack === "boolean") return nav.canGoBack;
  // Older browsers: trust history only when we were opened from inside the app.
  try {
    return (
      window.history.length > 1 && new URL(document.referrer).origin === window.location.origin
    );
  } catch {
    return false;
  }
}

/**
 * Goes back to wherever the user came from inside Job Space (home, search,
 * another job), keeping its scroll position. Never sends them off the site:
 * with no in-app page behind them it opens `fallbackHref` instead.
 */
export default function BackButton({
  fallbackHref = "/",
  label = "Back",
  className = "",
}: {
  fallbackHref?: string;
  label?: string;
  className?: string;
}) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => (canGoBackInApp() ? router.back() : router.push(fallbackHref))}
      className={`text-subtle hover:text-fg inline-flex items-center gap-1.5 text-[15px] font-medium ${className}`}
    >
      <ArrowLeft size={16} aria-hidden />
      {label}
    </button>
  );
}
