"use client";

import { useSyncExternalStore } from "react";

/**
 * Saved jobs for guests, kept in this browser. No login needed to save.
 * When sign in exists, these ids get merged into the user's account.
 */

const KEY = "jobspace:saved-jobs";
const MAX_SAVED = 200;
const listeners = new Set<() => void>();

function readRaw(): string {
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function parse(raw: string): string[] {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

export function useIsSaved(jobId: string): boolean {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "[]");
  return parse(raw).includes(jobId);
}

export function toggleSaved(jobId: string): void {
  const ids = parse(readRaw());
  const next = ids.includes(jobId)
    ? ids.filter((id) => id !== jobId)
    : [jobId, ...ids].slice(0, MAX_SAVED);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage blocked (private mode): saving silently does nothing.
  }
  listeners.forEach((listener) => listener());
}
