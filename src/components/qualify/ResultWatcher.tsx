"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { finishAssessmentWindow, hasAssessmentWindow } from "./assessment-window";

const EVERY_MS = 5 * 60_000;
const ACTIVE_MS = 65_000;

export default function ResultWatcher({ resultPath, submitted = false }: { resultPath: string; submitted?: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (submitted) finishAssessmentWindow(resultPath);
    let last = Date.now();
    const check = () => {
      if (document.visibilityState !== "visible" && !hasAssessmentWindow(resultPath)) return;
      const interval = hasAssessmentWindow(resultPath) ? ACTIVE_MS : EVERY_MS;
      if (Date.now() - last < interval) return;
      last = Date.now();
      router.refresh();
    };
    const id = setInterval(check, ACTIVE_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - last > 15_000) {
        last = Date.now();
        router.refresh();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [router, resultPath, submitted]);
  return null;
}
