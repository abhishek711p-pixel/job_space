"use client";

import { useRef, useSyncExternalStore } from "react";
import BrandLogo from "./BrandLogo";
import { RAIL_KEY } from "@/lib/account/rail";

const WIDE = "(min-width: 80rem)";
/** Matches the --rail transition in globals.css, plus a little slack. */
const MOVE_MS = 520;

function isOpen(): boolean {
  const set = document.documentElement.getAttribute("data-rail");
  return set ? set === "expanded" : window.matchMedia(WIDE).matches;
}

function subscribe(onChange: () => void) {
  const media = window.matchMedia(WIDE);
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-rail"] });
  media.addEventListener("change", onChange);
  return () => {
    observer.disconnect();
    media.removeEventListener("change", onChange);
  };
}

/**
 * The PW mark opens and closes the My space rail. Closed: just the mark. Open: the
 * mark turns one full circle and "Job Space" slides out beside it while the rail
 * widens; closing plays the same motion backwards. <html data-rail> is the only
 * state, so the mark, the words and the rail can never disagree, and a click
 * mid-way simply reverses the transitions from wherever they are.
 */
export default function RailToggle() {
  const open = useSyncExternalStore(subscribe, isOpen, () => true);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);

  function toggle() {
    const root = document.documentElement;
    const next = isOpen() ? "collapsed" : "expanded";
    // The rail width only animates during a toggle, never on page changes.
    root.setAttribute("data-rail-moving", "");
    if (settle.current) clearTimeout(settle.current);
    settle.current = setTimeout(() => root.removeAttribute("data-rail-moving"), MOVE_MS);
    root.setAttribute("data-rail", next);
    try {
      localStorage.setItem(RAIL_KEY, next);
    } catch {}
  }

  // 12px in from the rail's padding puts the mark on the rail's icon column.
  return (
    <button
      type="button"
      onClick={toggle}
      aria-controls="app-rail"
      aria-expanded={open}
      aria-label={open ? "Collapse sidebar" : "Expand sidebar"}
      title={open ? "Collapse sidebar" : "Expand sidebar"}
      className="hover:bg-surface flex h-11 shrink-0 items-center rounded-xl pr-3 pl-3 transition-colors"
    >
      <span className="rail-open:rotate-[360deg] ease-rail grid place-items-center transition-transform duration-[600ms] motion-reduce:transition-none">
        <BrandLogo size={30} />
      </span>
      <span className="ease-rail rail-open:grid-cols-[1fr] grid grid-cols-[0fr] transition-[grid-template-columns] duration-[420ms] motion-reduce:transition-none">
        <span className="overflow-hidden">
          <span className="text-fg rail-open:translate-x-0 rail-open:opacity-100 rail-open:delay-150 block -translate-x-1.5 pl-2.5 text-[16px] font-semibold tracking-tight whitespace-nowrap opacity-0 transition-[opacity,translate] duration-300 motion-reduce:transition-none">
            Job Space
          </span>
        </span>
      </span>
    </button>
  );
}
