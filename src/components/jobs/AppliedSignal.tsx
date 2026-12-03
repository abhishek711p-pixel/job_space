"use client";

import { Check, Users } from "lucide-react";
import { useHasApplied } from "@/lib/jobs/applied-jobs";

/** "Applied" for a job the learner applied to; otherwise how many people applied. */
export default function AppliedSignal({
  jobId,
  applicantsLabel,
}: {
  jobId: string;
  applicantsLabel: string;
}) {
  const applied = useHasApplied(jobId);
  if (applied) {
    return (
      <span className="bg-success-soft text-success inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[13px] font-semibold">
        <Check size={14} strokeWidth={2.5} aria-hidden />
        Applied
      </span>
    );
  }
  return (
    <span className="text-subtle flex items-center gap-1.5">
      <Users size={15} aria-hidden />
      {applicantsLabel}
    </span>
  );
}
