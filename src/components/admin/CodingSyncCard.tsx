"use client";

import { useState, useTransition } from "react";
import { RefreshCw } from "lucide-react";
import { runCodingSyncAction } from "@/app/admin/coding/actions";

const RUN_TEXT: Record<string, string> = {
  done: "Done",
  busy: "Another sync is running. Try again in a minute.",
  off: "LINEUPX_SSO_KEY isn't set, so nothing is sent.",
  waiting: "LineupX asked us to wait. The rest goes on the next run.",
  auth: "LineupX refused the key. Check LINEUPX_SSO_KEY and the institute id.",
  bad: "LineupX refused the request.",
};

export default function CodingSyncCard({ queued, on }: { queued: number; on: boolean }) {
  const [text, setText] = useState("");
  const [pending, startTransition] = useTransition();
  return (
    <section className="border-line bg-surface rounded-2xl border p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-fg text-[17px] font-semibold">LineupX coding profiles</h2>
          <p className="text-subtle text-sm">
            {on ? `${queued} waiting to be sent.` : "Off: add LINEUPX_SSO_KEY to switch it on."} A
            scheduled job sends them; this sends now.
          </p>
        </div>
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              setText("");
              const run = await runCodingSyncAction();
              setText(
                `${RUN_TEXT[run.status] ?? run.status}${run.sent ? `. Sent ${run.sent}.` : ""}${run.message && run.status !== "off" ? ` (${run.message})` : ""}`,
              );
            })
          }
          className="bg-fg text-canvas flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-60"
        >
          <RefreshCw size={15} className={pending ? "animate-spin" : ""} aria-hidden />
          {pending ? "Sending…" : "Sync now"}
        </button>
      </div>
      <p aria-live="polite" className="text-fg mt-2 text-sm empty:hidden">
        {text}
      </p>
    </section>
  );
}
