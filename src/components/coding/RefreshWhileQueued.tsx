"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** While LineupX is reading the profiles, check again every 8 s for up to two minutes. */
export default function RefreshWhileQueued({ queued }: { queued: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!queued) return;
    let ticks = 0;
    const id = setInterval(() => {
      ticks += 1;
      if (ticks > 15) clearInterval(id);
      else router.refresh();
    }, 8000);
    return () => clearInterval(id);
  }, [queued, router]);
  return null;
}
