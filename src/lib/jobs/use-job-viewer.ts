"use client";

import { useEffect, useState } from "react";
import { getJobViewerAction, type JobViewer } from "@/app/jobs/[id]/viewer-actions";

// The job page renders the Apply button twice (desktop header, mobile bar) plus the
// steps card; they share one request per job per page load.
const inflight = new Map<string, Promise<JobViewer | null>>();

function load(jobId: string): Promise<JobViewer | null> {
  let p = inflight.get(jobId);
  if (!p) {
    p = getJobViewerAction(jobId).catch(() => null);
    inflight.set(jobId, p);
    void p.finally(() => {
      window.setTimeout(() => inflight.delete(jobId), 2000);
    });
  }
  return p;
}

/** On sign-out, so a job page opened next can't reuse the last account's answer. */
export function clearJobViewers(): void {
  inflight.clear();
}

/** null until loaded, or when the request failed: callers keep the guest view. */
export function useJobViewer(jobId: string): JobViewer | null {
  const [viewer, setViewer] = useState<JobViewer | null>(null);
  useEffect(() => {
    let live = true;
    void load(jobId).then((v) => {
      if (live) setViewer(v);
    });
    return () => {
      live = false;
    };
  }, [jobId]);
  return viewer;
}
