"use client";

import { X } from "lucide-react";
import { ANNOUNCEMENT_ATTR, ANNOUNCEMENT_KEY } from "@/lib/announcement";

/** Hides the announcement bar and remembers it in this browser for this announcement. */
export default function DismissAnnouncement({ id }: { id: string }) {
  return (
    <button
      type="button"
      aria-label="Dismiss announcement"
      onClick={() => {
        try {
          localStorage.setItem(ANNOUNCEMENT_KEY, id);
        } catch {
          // Private mode: it still hides for this visit.
        }
        document.documentElement.setAttribute(ANNOUNCEMENT_ATTR, id);
      }}
      className="text-subtle hover:text-fg hover:bg-fg/5 grid h-7 w-7 shrink-0 place-items-center rounded-lg transition-colors"
    >
      <X size={15} aria-hidden />
    </button>
  );
}
