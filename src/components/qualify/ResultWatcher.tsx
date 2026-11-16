"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const EVERY_MS = 5 * 60_000;

/**
 * While the result is awaited, checks again every 5 minutes and whenever the
 * learner comes back to the tab. Once it is declared, the same page shows it.
 * Hidden tabs never check, so a forgotten tab costs nothing.
 */
export default function ResultWatcher() {
  const router = useRouter();
  useEffect(() => {
    let last = Date.now();
    const check = () => {
      if (document.visibilityState !== "visible") return;
      last = Date.now();
      router.refresh();
    };
    const id = setInterval(check, EVERY_MS);
    const onVisible = () => {
      if (Date.now() - last > 60_000) check();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router]);
  return null;
}
