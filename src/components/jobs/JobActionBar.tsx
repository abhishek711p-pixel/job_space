"use client";

import Link from "@/components/ui/Link";
import { Check, Share } from "lucide-react";
import SaveJobButton from "@/components/jobs/SaveJobButton";
import { useJobViewer } from "@/lib/jobs/use-job-viewer";

type Props = {
  jobId: string;
  title: string;
  companyName: string;
  applyHref: string;
  inline?: boolean;
};

export default function JobActionBar({
  jobId,
  title,
  companyName,
  applyHref,
  inline = false,
}: Props) {
  const applied = Boolean(useJobViewer(jobId)?.applied);
  const href = applied ? "/applications" : applyHref;
  const label = applied ? (
    <>
      <Check size={18} aria-hidden />
      Applied
    </>
  ) : (
    "Apply"
  );
  const applyTone = applied
    ? "bg-success-soft text-success gap-1.5"
    : "bg-accent shadow-accent text-white hover:brightness-95";

  async function share() {
    const url = window.location.href.split("#")[0];
    const data = { title: `${title} at ${companyName}`, url };
    try {
      if (navigator.share) await navigator.share(data);
      else await navigator.clipboard.writeText(url);
    } catch {}
  }

  if (inline) {
    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={share}
          aria-label={`Share ${title}`}
          className="border-line bg-surface text-fg hover:bg-canvas grid h-11 w-11 shrink-0 place-items-center rounded-xl border transition-colors"
        >
          <Share size={18} aria-hidden />
        </button>
        <span className="border-line bg-surface grid h-11 w-11 place-items-center rounded-xl border">
          <SaveJobButton jobId={jobId} title={title} />
        </span>
        <Link
          href={href}
          className={`${applyTone} flex h-11 items-center rounded-xl px-7 text-[16px] font-semibold transition`}
        >
          {label}
        </Link>
      </div>
    );
  }

  return (
    <div className="border-line bg-surface/95 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
        <SaveJobButton jobId={jobId} title={title} size="lg" />
        <button
          type="button"
          onClick={share}
          aria-label={`Share ${title}`}
          className="border-line bg-surface text-fg hover:bg-canvas grid h-13 w-13 shrink-0 place-items-center rounded-2xl border transition-colors"
        >
          <Share size={20} aria-hidden />
        </button>
        <Link
          href={href}
          className={`${applyTone} flex h-13 flex-1 items-center justify-center rounded-2xl text-lg font-semibold transition`}
        >
          {label}
        </Link>
      </div>
    </div>
  );
}
