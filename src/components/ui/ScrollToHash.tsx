"use client";

import { useEffect } from "react";

/** Scrolls to a section on this page without leaving "#id" in the address bar. */
export function scrollToSection(id: string, smooth = true): boolean {
  const el = document.getElementById(id);
  if (!el) return false;
  el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  return true;
}

/**
 * When the page opens on "#id" (for example "PW Job Passport" from another page,
 * or /passport sending a signed-out visitor to /recruiters#passport), scrolls to
 * the section and then removes "#id" from the address bar, so the URL stays the
 * plain page URL. Next.js also misses the scroll when the section streams in late.
 */
export default function ScrollToHash({ id }: { id: string }) {
  useEffect(() => {
    if (window.location.hash !== `#${id}`) return;
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    if (top < 0 || top >= 120) scrollToSection(id, false);
    // Keep Next.js's own history state; only the URL text changes.
    window.history.replaceState(
      window.history.state,
      "",
      window.location.pathname + window.location.search,
    );
  }, [id]);
  return null;
}
