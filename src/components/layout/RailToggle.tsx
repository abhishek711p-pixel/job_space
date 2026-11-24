"use client";

import { useSyncExternalStore } from "react";
import { Menu } from "lucide-react";
import { RAIL_KEY } from "@/lib/account/rail";

const WIDE = "(min-width: 80rem)";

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

export default function RailToggle() {
  const open = useSyncExternalStore(subscribe, isOpen, () => true);

  function toggle() {
    const next = open ? "collapsed" : "expanded";
    document.documentElement.setAttribute("data-rail", next);
    try {
      localStorage.setItem(RAIL_KEY, next);
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-controls="app-rail"
      aria-expanded={open}
      aria-label={open ? "Collapse sidebar" : "Expand sidebar"}
      title={open ? "Collapse sidebar" : "Expand sidebar"}
      className="text-subtle hover:bg-surface hover:text-fg with-rail:grid hidden h-11 w-11 shrink-0 place-items-center rounded-xl transition-colors"
    >
      <Menu size={20} aria-hidden />
    </button>
  );
}
