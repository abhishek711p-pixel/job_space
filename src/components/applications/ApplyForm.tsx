"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { submitApplicationAction } from "@/app/jobs/[id]/apply/actions";
import { NOTE_MAX } from "@/lib/applications/status";

type Props = {
  jobId: string;
  companyName: string;
  applicationsLeft: number;
  applicationsTotal: number;
};

export default function ApplyForm({
  jobId,
  companyName,
  applicationsLeft,
  applicationsTotal,
}: Props) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function send() {
    setError("");
    startTransition(async () => {
      try {
        const result = await submitApplicationAction(jobId, note);
        if (!result.ok) {
          setError(result.error);
          if (result.refresh) router.refresh();
          return;
        }
        router.push(`/applications?applied=${encodeURIComponent(jobId)}`);
      } catch {
        setError("Couldn't send it. Check your connection and try again.");
      }
    });
  }
  return(<>

    </>
    
  );
  // return (
  //   <section
  //     aria-labelledby="send-heading"
  //     className="border-line bg-surface mt-6 rounded-2xl border p-5"
  //   >
  //     <h2 id="send-heading" className="text-fg text-[18px] font-semibold">
  //       Send your application
  //     </h2>
  //     <p className="text-subtle mt-1 text-[15px] leading-relaxed">
  //       {companyName} gets your profile, resume and passport scores. This uses 1 of your{" "}
  //       {applicationsLeft} applications left (out of {applicationsTotal}).
  //     </p>

  //     <label htmlFor="apply-note" className="text-fg mt-5 block text-[15px] font-semibold">
  //       Note to {companyName} <span className="text-subtle font-normal">(optional)</span>
  //     </label>
  //     <textarea
  //       id="apply-note"
  //       value={note}
  //       onChange={(e) => setNote(e.target.value.slice(0, NOTE_MAX))}
  //       rows={4}
  //       maxLength={NOTE_MAX}
  //       placeholder="Why this role, or anything the passport doesn't show."
  //       className="ui-input mt-2 w-full resize-y"
  //     />
  //     <p className="text-subtle mt-1 text-right text-[13px] tabular-nums">
  //       {note.length}/{NOTE_MAX}
  //     </p>

  //     <p role="alert" className="text-danger mt-2 text-[15px] empty:hidden">
  //       {error}
  //     </p>

  //     <button
  //       type="button"
  //       onClick={send}
  //       disabled={pending}
  //       className="bg-accent shadow-accent mt-4 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-[16px] font-semibold text-white transition hover:brightness-95 disabled:opacity-60"
  //     >
  //       <Send size={18} aria-hidden />
  //       {pending ? "Sending…" : `Send to ${companyName}`}
  //     </button>
  //     <p className="text-subtle mt-3 text-[13px] leading-relaxed">
  //       You can apply to each job once. An application can&apos;t be taken back, and the one it uses
  //       isn&apos;t returned.
  //     </p>
  //   </section>
  // );
}
