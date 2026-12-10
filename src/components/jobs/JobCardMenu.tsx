"use client";

import { useEffect, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import ShareOptions from "@/components/ui/ShareOptions";

type Props = { jobId: string; title: string; companyName: string };

export default function JobCardMenu({ jobId, title, companyName }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative z-10">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`More options for ${title}`}
        className="text-subtle hover:bg-canvas hover:text-fg grid h-9 w-9 place-items-center rounded-full transition-colors"
      >
        <MoreHorizontal size={18} aria-hidden />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label={`Share ${title}`}
          className="border-line bg-surface absolute top-10 right-0 rounded-xl border p-2 shadow-lg"
        >
          <p className="text-subtle px-1 pb-2 text-[12.5px] font-medium">Share this job</p>
          <ShareOptions
            href={`/jobs/${jobId}`}
            text={`${title} at ${companyName} on Job Space`}
            onDone={() => setOpen(false)}
          />
        </div>
      )}
    </div>
  );
}
