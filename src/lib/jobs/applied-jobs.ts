"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Which of the jobs on screen the signed-in learner applied to, for the "Applied" pill
 * on job cards. The server decides (GET /api/me/applications/status, session cookie
 * only); this only remembers the answer for the cards on the current page.
 *
 * - Every page view asks again, so a sign-in or sign-out by soft navigation, an expired
 *   session or another account on the same browser is picked up.
 * - Signing out wipes it at once (clearApplied), before the next page renders.
 * - Coming back to the tab asks again, for a sign-out in another tab.
 * - An answer that arrives after a wipe is thrown away.
 */

const MAX_PER_REQUEST = 100;

let known = new Map<string, boolean>();
const watched = new Map<string, number>(); // jobId -> how many cards show it
const listeners = new Set<() => void>();
let generation = 0;
let refreshAll = false;
let timer: ReturnType<typeof setTimeout> | null = null;

function emit() {
  for (const listener of listeners) listener();
}

function schedule() {
  if (timer) return;
  // Wait a tick so every card that mounts in this render is asked about in one request.
  timer = setTimeout(() => {
    timer = null;
    void fetchStatus();
  }, 0);
}

async function fetchStatus() {
  const all = refreshAll;
  refreshAll = false;
  const ids = [...watched.keys()].filter((id) => all || !known.has(id));
  if (ids.length === 0) return;
  const gen = generation;

  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += MAX_PER_REQUEST)
    chunks.push(ids.slice(i, i + MAX_PER_REQUEST));

  const answers = await Promise.all(
    chunks.map(async (chunk) => {
      try {
        const res = await fetch(`/api/me/applications/status?jobIds=${chunk.join(",")}`, {
          cache: "no-store",
          credentials: "same-origin",
        });
        // Signed out or session expired: none of these are applied.
        if (res.status === 401) return { chunk, applied: new Set<string>() };
        if (!res.ok) return null;
        const body = (await res.json()) as { applied?: Record<string, string> };
        return { chunk, applied: new Set(Object.keys(body.applied ?? {})) };
      } catch {
        return null;
      }
    }),
  );
  if (gen !== generation) return; // Signed out (or refreshed) while this was in flight.

  const next = all ? new Map<string, boolean>() : new Map(known);
  for (const answer of answers) {
    if (!answer) continue;
    for (const id of answer.chunk) next.set(id, answer.applied.has(id));
  }
  known = next;
  emit();
}

function refresh() {
  generation += 1;
  refreshAll = true;
  schedule();
}

function watch(jobId: string, listener: () => void) {
  const newPage = watched.size === 0;
  listeners.add(listener);
  watched.set(jobId, (watched.get(jobId) ?? 0) + 1);
  // The first card on a page view re-asks for everything; later ones only add their job.
  if (newPage) refresh();
  else if (!known.has(jobId)) schedule();
  return () => {
    listeners.delete(listener);
    const count = (watched.get(jobId) ?? 1) - 1;
    if (count > 0) watched.set(jobId, count);
    else watched.delete(jobId);
  };
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && watched.size > 0) refresh();
  });
}

/** True only when the server said the signed-in learner applied to this job. */
export function useHasApplied(jobId: string): boolean {
  const subscribe = useCallback((listener: () => void) => watch(jobId, listener), [jobId]);
  return useSyncExternalStore(
    subscribe,
    () => known.get(jobId) === true,
    () => false,
  );
}

/** Right after a successful application, so cards update without waiting for a request. */
export function markApplied(jobId: string): void {
  if (known.get(jobId) === true) return;
  known = new Map(known).set(jobId, true);
  emit();
}

/** On sign-out: forget everything now and ignore answers still in flight. */
export function clearApplied(): void {
  generation += 1;
  refreshAll = false;
  known = new Map();
  emit();
}
