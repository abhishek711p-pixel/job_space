"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { submitApplicationAction } from "@/app/jobs/[id]/apply/actions";
import { markApplied } from "@/lib/jobs/applied-jobs";

type Props = {
  jobId: string;
  companyName: string;
  /** One line on why the learner can apply: the job's level and their passport. */
  eligibility: string;
  applicationsLeft: number;
};

/** The Apply step: what applying shares, one button, and the one rule to know. */
export default function ApplyForm({ jobId, companyName, eligibility, applicationsLeft }: Props) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function apply() {
    setError("");
    startTransition(async () => {
      try {
        const result = await submitApplicationAction(jobId, "");
        if (!result.ok) {
          setError(result.error);
          if (result.refresh) router.refresh();
          return;
        }
        markApplied(jobId);
        router.push(`/applications?applied=${encodeURIComponent(jobId)}`);
      } catch {
        setError("Couldn't apply. Check your connection and try again.");
      }
    });
  }

  return (
    <section aria-labelledby="apply-heading" className="mt-7">
      <h1 id="apply-heading" className="text-fg text-[28px] leading-tight font-bold tracking-tight">
        Apply to {companyName}
      </h1>
      <p className="text-subtle mt-2 text-[16px] leading-relaxed">
        {eligibility} Applying shares your profile, resume and passport scores, and uses 1 of your{" "}
        {applicationsLeft} {applicationsLeft === 1 ? "application" : "applications"} left.
      </p>

      <p role="alert" className="text-danger mt-4 text-[15px] empty:hidden">
        {error}
      </p>

      <button
        type="button"
        onClick={apply}
        disabled={pending}
        className="bg-accent mt-5 flex w-full items-center justify-center rounded-2xl py-3.5 text-[16px] font-semibold text-white transition hover:brightness-95 active:brightness-90 disabled:opacity-60"
      >
        {pending ? "Applying…" : "Apply"}
      </button>
      <p className="text-subtle mt-2.5 text-center text-[13px] leading-relaxed">
        One application per job. It can&apos;t be undone.
      </p>
    </section>
  );
}
