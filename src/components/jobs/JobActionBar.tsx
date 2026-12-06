"use client";

import ApplyLink from "@/components/jobs/ApplyLink";
import { Check, X } from "lucide-react";
import SaveJobButton from "@/components/jobs/SaveJobButton";
import { useJobViewer } from "@/lib/jobs/use-job-viewer";

type Props = {
  jobId: string;
  title: string;
  applyHref: string;
  inline?: boolean;
  applyLabel?: string;
  appliedLabel?: string;
};

export default function JobActionBar({
  jobId,
  title,
  applyHref,
  inline = false,
  applyLabel = "Apply",
  appliedLabel = "Applied",
}: Props) {
  const status = useJobViewer(jobId)?.applied?.status ?? null;
  const applied = status !== null;
  const rejected = status === "NOT_SELECTED";
  const href = applied ? "/applications" : applyHref;
  const label = rejected ? (
    <>
      <X size={18} strokeWidth={2.5} aria-hidden />
      Not selected
    </>
  ) : applied ? (
    <>
      <Check size={18} aria-hidden />
      {status === "SELECTED" ? "Selected" : appliedLabel}
    </>
  ) : (
    applyLabel
  );
  const applyTone = rejected
    ? "bg-danger-soft text-danger gap-1.5"
    : applied
      ? "bg-success-soft text-success gap-1.5"
      : "bg-accent shadow-accent text-white hover:brightness-95";

  if (inline) {
    return (
      <div className="flex items-center gap-2">
        <span className="border-line bg-surface grid h-11 w-11 place-items-center rounded-xl border">
          <SaveJobButton jobId={jobId} title={title} />
        </span>
        <ApplyLink
          href={href}
          className={`${applyTone} flex h-11 items-center rounded-xl px-7 text-[16px] font-semibold transition`}
        >
          {label}
        </ApplyLink>
      </div>
    );
  }

  return (
    <div className="border-line bg-surface/95 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
        <SaveJobButton jobId={jobId} title={title} size="lg" />
        <ApplyLink
          href={href}
          className={`${applyTone} flex h-13 flex-1 items-center justify-center rounded-2xl text-lg font-semibold transition`}
        >
          {label}
        </ApplyLink>
      </div>
    </div>
  );
}
