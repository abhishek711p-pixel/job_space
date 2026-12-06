"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

type NavigationLike = { canGoBack?: boolean };

function canGoBackInApp(): boolean {
  const nav = (window as unknown as { navigation?: NavigationLike }).navigation;
  if (typeof nav?.canGoBack === "boolean") return nav.canGoBack;
  try {
    return (
      window.history.length > 1 && new URL(document.referrer).origin === window.location.origin
    );
  } catch {
    return false;
  }
}

/** Back to the previous page. Hidden on phones, which have the system back gesture. */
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
      className={`text-subtle hover:text-fg hidden items-center gap-1.5 text-[15px] font-medium md:inline-flex ${className}`}
    >
      <ArrowLeft size={16} aria-hidden />
      {label}
    </button>
  );
}
