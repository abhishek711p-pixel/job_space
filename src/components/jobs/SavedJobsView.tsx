"use client";

import { jobPath } from "@/lib/jobs/paths";
import { useEffect, useState } from "react";
import { Bookmark } from "lucide-react";
import EmptyState from "@/components/account/EmptyState";
import Link from "@/components/ui/Link";
import CompanyLogo from "@/components/jobs/CompanyLogo";
import JobCard from "@/components/jobs/JobCard";
import SaveJobButton from "@/components/jobs/SaveJobButton";
import { getSavedJobCardsAction } from "@/app/saved/actions";
import type { CmsLevelConfig } from "@/lib/cms/types";
import { buildJobCardView, type JobCardData } from "@/lib/jobs/card";
import { removeSaved, useSavedIds } from "@/lib/saved-jobs";

function Skeleton() {
  return (
    <ul className="mt-6 space-y-3" aria-busy="true" aria-label="Loading saved jobs">
      {[0, 1, 2].map((i) => (
        <li key={i} className="border-line bg-surface h-36 animate-pulse rounded-2xl border" />
      ))}
    </ul>
  );
}

function SavedRow({ job, levels }: { job: JobCardData; levels?: readonly CmsLevelConfig[] }) {
  const view = buildJobCardView(job, { showFullTime: true, levels });
  return (
    <li className="hover:bg-canvas relative flex items-center gap-3.5 px-4 py-3.5 transition-colors">
      <CompanyLogo name={job.companyName} color={job.logoColor} logoUrl={job.logoUrl} size={40} />
      <div className="min-w-0 flex-1">
        <h3 className="text-fg truncate text-[15px] leading-6 font-semibold">
          <Link href={jobPath(job)} className="after:absolute after:inset-0">
            {job.title}
          </Link>
        </h3>
        <p className="text-subtle truncate text-[12.5px] leading-[18px]">
          {job.companyName} · {view.meta}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-fg text-[14px] leading-6 font-bold">
          {view.pay
            ? `${view.pay.primary}${view.pay.unit ? ` ${view.pay.unit}` : ""}`
            : view.noPayLabel}
        </p>
        <p className="text-subtle text-[12px] leading-[18px]">{view.postedLabel}</p>
      </div>
      <span className="relative z-10 shrink-0">
        <SaveJobButton jobId={job.id} title={job.title} />
      </span>
    </li>
  );
}

export default function SavedJobsView({
  levels,
  emptyTitle = "No saved jobs yet",
  emptyBody = "Tap the bookmark on any job to keep it here.",
  errorBody = "We couldn't load your saved jobs. Check your connection and try again.",
}: {
  levels?: readonly CmsLevelConfig[];
  emptyTitle?: string;
  emptyBody?: string;
  errorBody?: string;
}) {
  const ids = useSavedIds();
  const [cards, setCards] = useState<Map<string, JobCardData>>(new Map());
  const [closed, setClosed] = useState<string[]>([]);
  const [loaded, setLoaded] = useState<Set<string>>(new Set());
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const missing = ids?.filter((id) => !loaded.has(id)) ?? [];
  const missingKey = missing.join(",");

  useEffect(() => {
    if (!missingKey) return;
    const wanted = missingKey.split(",");
    let cancelled = false;
    getSavedJobCardsAction(wanted)
      .then((result) => {
        if (cancelled) return;
        setCards((prev) => {
          const next = new Map(prev);
          result.cards.forEach((c) => next.set(c.id, c));
          return next;
        });
        setClosed((prev) => [...new Set([...prev, ...result.closedIds])]);
        setLoaded((prev) => new Set([...prev, ...wanted]));
        setError(false);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [missingKey, attempt]);

  if (ids === null) return <Skeleton />;

  if (ids.length === 0) {
    return (
      <EmptyState
        icon={Bookmark}
        title={emptyTitle}
        body={emptyBody}
        action={{ href: "/jobs", label: "Browse jobs" }}
      />
    );
  }

  if (error) {
    return (
      <div role="alert" className="border-line bg-surface mt-6 rounded-2xl border p-5">
        <p className="text-fg text-[15px]">{errorBody}</p>
        <button
          type="button"
          onClick={() => {
            setError(false);
            setAttempt((n) => n + 1);
          }}
          className="bg-fg text-canvas mt-4 rounded-xl px-5 py-2.5 text-[15px] font-semibold"
        >
          Try again
        </button>
      </div>
    );
  }

  if (missing.length > 0 && cards.size === 0) return <Skeleton />;

  const visible = ids.flatMap((id) => {
    const card = cards.get(id);
    return card ? [card] : [];
  });
  const closedNow = closed.filter((id) => ids.includes(id));

  return (
    <>
      <p className="text-subtle mt-5 text-[15px] lg:hidden">
        {visible.length} {visible.length === 1 ? "job" : "jobs"} saved
      </p>
      {/* Desktop: one compact list, pay and posted date on the right. */}
      <ul className="bg-surface divide-line mt-6 hidden divide-y overflow-hidden rounded-xl shadow-[0_0_0_1px_rgb(27_33_36/0.07),0_1px_1px_rgb(27_33_36/0.03),0_4px_8px_-2px_rgb(27_33_36/0.05),0_12px_24px_-12px_rgb(27_33_36/0.1)] lg:block">
        {visible.map((job) => (
          <SavedRow key={job.id} job={job} levels={levels} />
        ))}
      </ul>
      <ul className="mt-3 space-y-3 lg:hidden">
        {visible.map((job) => (
          <li key={job.id}>
            <JobCard job={job} levels={levels} />
          </li>
        ))}
      </ul>
      {closedNow.length > 0 && (
        <div className="border-line bg-surface mt-4 flex items-center justify-between gap-3 rounded-2xl border p-4">
          <p className="text-subtle text-[15px]">
            {closedNow.length} saved {closedNow.length === 1 ? "job has" : "jobs have"} closed.
          </p>
          <button
            type="button"
            onClick={() => removeSaved(closedNow)}
            className="text-accent shrink-0 text-[15px] font-semibold"
          >
            Remove
          </button>
        </div>
      )}
    </>
  );
}
