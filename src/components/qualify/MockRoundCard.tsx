"use client";

import { useState, useTransition } from "react";
import { ExternalLink, Mail, Sparkles } from "lucide-react";
import { emailMockLinkAction } from "@/app/qualify/actions";

export default function MockRoundCard({
  url,
  hasEmail,
}: {
  url: string | null;
  hasEmail: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [note, setNote] = useState("");

  return (
    <section className="bg-ink mt-6 rounded-2xl p-5 text-white">
      <p className="flex items-center gap-2 text-[17px] font-bold">
        <Sparkles size={18} className="text-accent" aria-hidden />
        Try a free mock round
      </p>
      <p className="mt-1.5 text-[15px] leading-relaxed text-white/75">
        Same format and timer as the real round. Nothing is scored or saved, so you can see what to
        expect.
      </p>
      {url && hasEmail ? (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await emailMockLinkAction();
              setNote(result.ok ? `Sent to ${result.to}. Open it on a laptop.` : result.error);
            })
          }
          className="bg-accent mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-[15px] font-semibold text-white disabled:opacity-60"
        >
          <Mail size={16} aria-hidden />
          {pending ? "Sending…" : "Email me the mock link"}
        </button>
      ) : url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-accent mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-[15px] font-semibold text-white"
        >
          <ExternalLink size={16} aria-hidden />
          Open the mock round
        </a>
      ) : (
        <p className="mt-4 rounded-xl bg-white/10 px-4 py-3 text-sm text-white/80">
          Mock rounds open soon.
        </p>
      )}
      {note && (
        <p role="status" className="mt-2 text-sm text-white/80">
          {note}
        </p>
      )}
    </section>
  );
}
