"use client";

import { useEffect, useRef, useState } from "react";
import { Share, X } from "lucide-react";
import ShareOptions from "@/components/ui/ShareOptions";

type Props = {
  name: string;
  /** The passport's public link, which anyone can open without signing in. */
  sharePath: string;
};

export default function PassportActions({ name, sharePath }: Props) {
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
    <div ref={rootRef} className="mt-6">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="share-passport"
        className="border-line bg-surface text-fg hover:bg-canvas flex w-full items-center justify-center gap-2.5 rounded-2xl border py-4 text-[17px] font-semibold"
      >
        {open ? <X size={19} aria-hidden /> : <Share size={19} aria-hidden />}
        {open ? "Close" : "Share passport"}
      </button>
      {open && (
        <div id="share-passport" className="border-line bg-surface mt-2 rounded-2xl border p-3">
          <p className="text-subtle px-1 pb-2.5 text-[13.5px]">
            Anyone with the link sees your passport: level, scores and skills. Not your phone, email
            or resume.
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <ShareOptions
              href={sharePath}
              title="PW Job Passport"
              text={`${name}'s PW Job Passport`}
              look="grid"
              onDone={() => setOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
