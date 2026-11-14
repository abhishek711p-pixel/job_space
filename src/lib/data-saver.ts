"use client";

import { useSyncExternalStore } from "react";
import { DATA_SAVER_KEY } from "@/lib/data-saver-script";

/**
 * Data saver lives on <html data-saver="on">, set before paint by DATA_SAVER_SCRIPT.
 * CSS reads that attribute (no images, no animations); this hook lets components
 * read it too (links stop prefetching). It is per device on purpose: the same
 * learner may want it on mobile data and off on Wi-Fi.
 */

const listeners = new Set<() => void>();

function read(): boolean {
  return document.documentElement.getAttribute("data-saver") === "on";
}

function apply(on: boolean) {
  if (on) document.documentElement.setAttribute("data-saver", "on");
  else document.documentElement.removeAttribute("data-saver");
  listeners.forEach((l) => l());
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  // Another tab changed it.
  const onStorage = (e: StorageEvent) => {
    if (e.key === DATA_SAVER_KEY && e.newValue) apply(e.newValue === "on");
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

export function useDataSaver(): boolean {
  return useSyncExternalStore(subscribe, read, () => false);
}

export function setDataSaver(on: boolean): void {
  try {
    localStorage.setItem(DATA_SAVER_KEY, on ? "on" : "off");
  } catch {
    // Storage blocked: still applies for this visit.
  }
  apply(on);
}
