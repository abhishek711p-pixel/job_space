"use client";

import { useSyncExternalStore } from "react";
import { setSavedJobAction } from "@/app/saved/actions";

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

function write(ids: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids.slice(0, MAX_SAVED)));
  } catch {}
  listeners.forEach((listener) => listener());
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

function useRaw(): string {
  return useSyncExternalStore(subscribe, readRaw, () => "[]");
}

export function useIsSaved(jobId: string): boolean {
  return parse(useRaw()).includes(jobId);
}

export function useSavedIds(): string[] | null {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "__server__");
  return raw === "__server__" ? null : parse(raw);
}

export function getSavedIds(): string[] {
  return parse(readRaw());
}

// Learned from the first save call of this page load. A known guest is sent to
// sign in without the bookmark flashing on first.
let viewerSignedIn: boolean | null = null;

/**
 * Saves or unsaves the job. Signed-in users see it at once and the account is
 * updated in the background. Saving needs an account: for a guest nothing is
 * kept and `needsSignIn` is true, so the caller can send them to sign in.
 */
export async function toggleSaved(
  jobId: string,
): Promise<{ saved: boolean; needsSignIn: boolean }> {
  const ids = getSavedIds();
  const saved = !ids.includes(jobId);
  if (saved && viewerSignedIn === false) return { saved: false, needsSignIn: true };

  write(saved ? [jobId, ...ids] : ids.filter((id) => id !== jobId));
  try {
    const { signedIn } = await setSavedJobAction(jobId, saved);
    viewerSignedIn = signedIn;
    if (!signedIn && saved) {
      write(getSavedIds().filter((id) => id !== jobId));
      return { saved: false, needsSignIn: true };
    }
  } catch {
    // Offline or a server error: keep it on this device; it syncs on the next visit.
  }
  return { saved, needsSignIn: false };
}

const PENDING_KEY = "jobspace:pending-save";

/** Remembers the job a guest tried to save, so it is saved once they sign in. */
export function setPendingSave(jobId: string): void {
  try {
    sessionStorage.setItem(PENDING_KEY, jobId);
    // Make the saved list sync again on the first page after sign-in.
    sessionStorage.removeItem(SYNC_FLAG);
  } catch {}
}

export function readPendingSave(): string | null {
  try {
    return sessionStorage.getItem(PENDING_KEY);
  } catch {
    return null;
  }
}

export function clearPendingSave(): void {
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {}
}

export function removeSaved(ids: string[]): void {
  const drop = new Set(ids);
  write(getSavedIds().filter((id) => !drop.has(id)));
  ids.forEach((id) => void setSavedJobAction(id, false).catch(() => undefined));
}

export function replaceSaved(ids: string[]): void {
  write(ids);
}

export function clearSaved(): void {
  viewerSignedIn = null;
  write([]);
  try {
    sessionStorage.removeItem(SYNC_FLAG);
  } catch {}
}

export const SYNC_FLAG = "jobspace:saved-synced";
