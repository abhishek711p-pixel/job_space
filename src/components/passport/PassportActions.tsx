"use client";

import { useRef, useState } from "react";
import { Check, ScanLine, Share2, X } from "lucide-react";

type Props = { hunterId: string; name: string; sample?: boolean; children: React.ReactNode };

/**
 * "Show to verify" opens the card full screen for an employer to scan.
 * `children` is the card to show. Share uses the phone's share sheet or copies the link.
 */
export default function PassportActions({ hunterId, name, sample = false, children }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href.split("#")[0];
    const text = sample ? "See what a PW JOB Passport looks like" : `${name}'s PW JOB Passport`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "PW JOB Passport", text, url });
        return;
      } catch {
        return; // closed the share sheet
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url);
    }
  }

  return (
    <>
      <div className="mt-8 grid grid-cols-[1.35fr_1fr] gap-3">
        <button
          type="button"
          onClick={() => dialogRef.current?.showModal()}
          className="bg-accent shadow-accent flex items-center justify-center gap-2.5 rounded-2xl py-4 text-[17px] font-semibold text-white transition hover:brightness-95"
        >
          <ScanLine size={19} aria-hidden />
          Show to verify
        </button>
        <button
          type="button"
          onClick={share}
          className="border-line bg-surface text-fg hover:bg-canvas flex items-center justify-center gap-2.5 rounded-2xl border py-4 text-[17px] font-semibold"
        >
          {copied ? <Check size={19} aria-hidden /> : <Share2 size={19} aria-hidden />}
          {copied ? "Link copied" : "Share"}
        </button>
      </div>

      <dialog
        ref={dialogRef}
        aria-label={`Passport ${hunterId}`}
        onClick={(e) => {
          if (e.target === dialogRef.current) dialogRef.current?.close();
        }}
        className="bg-canvas text-fg m-auto w-[min(100%-2rem,28rem)] max-w-none rounded-3xl p-0 backdrop:bg-black/60"
      >
        <div className="p-4 pb-6">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-[17px] font-semibold">
              {sample ? "Sample passport" : "Show this to the employer"}
            </p>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close"
              className="text-subtle hover:bg-surface hover:text-fg grid h-9 w-9 place-items-center rounded-full"
            >
              <X size={20} aria-hidden />
            </button>
          </div>
          {children}
          <p className="text-subtle mt-6 text-center text-sm leading-relaxed">
            {sample
              ? "On a real passport, the code opens a live check of your level and scores."
              : "The code opens a live check of your level and scores. Turn your screen brightness up."}
          </p>
        </div>
      </dialog>
    </>
  );
}
