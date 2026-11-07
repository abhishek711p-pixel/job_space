"use client";

import { useEffect } from "react";
import { syncSavedJobsAction } from "@/app/saved/actions";
import { getSavedIds, replaceSaved, SYNC_FLAG } from "@/lib/saved-jobs";

/**
 * Once per tab: merges this browser's saved jobs into the signed in account and
 * pulls the account's list back, so saves follow the learner across devices.
 * Does nothing for guests.
 */
export default function SavedJobsSync() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem(SYNC_FLAG)) return;
      sessionStorage.setItem(SYNC_FLAG, "1");
    } catch {
      // sessionStorage blocked: sync every load instead.
    }
    syncSavedJobsAction(getSavedIds())
      .then((ids) => {
        if (ids) replaceSaved(ids);
      })
      .catch(() => {
        try {
          sessionStorage.removeItem(SYNC_FLAG);
        } catch {
          // ignore
        }
      });
  }, []);
  return null;
}
