"use client";

import { Suspense, useEffect } from "react";
import { usePathname } from "next/navigation";
import { syncSavedJobsAction } from "@/app/saved/actions";
import {
  clearPendingSave,
  getSavedIds,
  readPendingSave,
  replaceSaved,
  SYNC_FLAG,
} from "@/lib/saved-jobs";

/**
 * Once per tab session, merges this device's saved list with the account's.
 * After sign-in it also saves the job a guest tapped Save on. The sign-in page
 * clears the flag, so the first page after signing in syncs again.
 */
function Sync() {
  const pathname = usePathname();
  useEffect(() => {
    // Mid sign-in: wait for the page after it, when the session exists.
    if (pathname.startsWith("/signin") || pathname.startsWith("/welcome")) return;
    try {
      if (sessionStorage.getItem(SYNC_FLAG)) return;
      sessionStorage.setItem(SYNC_FLAG, "1");
    } catch {}
    const pending = readPendingSave();
    const local = getSavedIds();
    syncSavedJobsAction(pending ? [pending, ...local.filter((id) => id !== pending)] : local)
      .then((ids) => {
        if (!ids) return; // Signed out: nothing to merge yet.
        replaceSaved(ids);
        clearPendingSave();
      })
      .catch(() => {
        try {
          sessionStorage.removeItem(SYNC_FLAG);
        } catch {}
      });
  }, [pathname]);
  return null;
}

/** usePathname needs a Suspense boundary so the root layout can still prerender. */
export default function SavedJobsSync() {
  return (
    <Suspense fallback={null}>
      <Sync />
    </Suspense>
  );
}
