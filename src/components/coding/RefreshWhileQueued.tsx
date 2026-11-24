"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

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
