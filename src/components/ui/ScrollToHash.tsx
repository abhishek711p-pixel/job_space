"use client";

import { useEffect } from "react";

/**
 * Scrolls to the element with this id when the URL ends in #id. Next.js does this
 * on its own most of the time, but misses it when the target streams in after the
 * navigation finishes (for example "PW Job Passport" from another page to /#passport).
 */
export default function ScrollToHash({ id }: { id: string }) {
  useEffect(() => {
    if (window.location.hash !== `#${id}`) return;
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    // Already in place (Next.js scrolled, or the browser did on a full load).
    if (top >= 0 && top < 120) return;
    el.scrollIntoView({ block: "start" });
  }, [id]);
  return null;
}
