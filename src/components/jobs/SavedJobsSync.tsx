"use client";

import { useEffect } from "react";
import { syncSavedJobsAction } from "@/app/saved/actions";
import { getSavedIds, replaceSaved, SYNC_FLAG } from "@/lib/saved-jobs";

export default function SavedJobsSync() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem(SYNC_FLAG)) return;
      sessionStorage.setItem(SYNC_FLAG, "1");
    } catch {}
    syncSavedJobsAction(getSavedIds())
      .then((ids) => {
        if (ids) replaceSaved(ids);
      })
      .catch(() => {
        try {
          sessionStorage.removeItem(SYNC_FLAG);
        } catch {}
      });
  }, []);
  return null;
}
