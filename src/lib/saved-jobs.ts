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

export function toggleSaved(jobId: string): void {
  const ids = getSavedIds();
  const saved = !ids.includes(jobId);
  write(saved ? [jobId, ...ids] : ids.filter((id) => id !== jobId));
  void setSavedJobAction(jobId, saved).catch(() => undefined);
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
  write([]);
  try {
    sessionStorage.removeItem(SYNC_FLAG);
  } catch {}
}

export const SYNC_FLAG = "jobspace:saved-synced";
