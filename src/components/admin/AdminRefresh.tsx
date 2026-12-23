"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AdminRefresh() {
  const router = useRouter();

  useEffect(() => {
    function refreshVisible() {
      if (document.visibilityState === "visible") router.refresh();
    }

    const interval = window.setInterval(refreshVisible, 10_000);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, [router]);

  return null;
}
