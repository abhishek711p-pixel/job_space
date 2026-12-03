"use client";

import { useSyncExternalStore } from "react";
import { getAppliedJobIdsAction } from "@/app/jobs/applied-actions";

// One request per page load, shared by every job card on the page.
let applied: ReadonlySet<string> = new Set();
let started = false;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function load() {
  if (started) return;
  started = true;
  getAppliedJobIdsAction()
    .then((ids) => {
      if (!ids?.length) return;
      applied = new Set([...applied, ...ids]);
      emit();
    })
    .catch(() => {
      started = false; // Try again on the next card that mounts.
    });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  load();
  return () => listeners.delete(listener);
}

/** True once we know the signed-in learner applied to this job. */
export function useHasApplied(jobId: string): boolean {
  return useSyncExternalStore(
    subscribe,
    () => applied.has(jobId),
    () => false,
  );
}

/** Call right after a successful application so cards update without a reload. */
export function markApplied(jobId: string): void {
  if (applied.has(jobId)) return;
  applied = new Set([...applied, jobId]);
  emit();
}
