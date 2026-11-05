"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Link2, MoreHorizontal, Share2 } from "lucide-react";

type Props = { jobId: string; title: string; companyName: string };

/** The "..." menu on a job card: share or copy the job link. No login needed. */
export default function JobCardMenu({ jobId, title, companyName }: Props) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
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

  const url = () => `${window.location.origin}/jobs/${jobId}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
        setOpen(false);
      }, 1200);
    } catch {
      window.prompt("Copy this link", url());
      setOpen(false);
    }
  }

  async function share() {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title,
          text: `${title} at ${companyName} on Job Space`,
          url: url(),
        });
      } catch {
        // closed the share sheet
      }
      setOpen(false);
    } else {
      await copy();
    }
  }

  const item =
    "text-fg hover:bg-canvas flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[15px]";

  return (
    <div ref={rootRef} className="relative z-10">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`More options for ${title}`}
        className="text-subtle hover:bg-canvas hover:text-fg grid h-9 w-9 place-items-center rounded-full transition-colors"
      >
        <MoreHorizontal size={18} aria-hidden />
      </button>
      {open && (
        <div
          role="menu"
          className="border-line bg-surface absolute top-10 right-0 w-44 rounded-xl border p-1 shadow-lg"
        >
          <button type="button" role="menuitem" onClick={share} className={item}>
            <Share2 size={16} aria-hidden />
            Share job
          </button>
          <button type="button" role="menuitem" onClick={copy} className={item}>
            {copied ? <Check size={16} aria-hidden /> : <Link2 size={16} aria-hidden />}
            {copied ? "Link copied" : "Copy link"}
          </button>
        </div>
      )}
    </div>
  );
}
