import Link from "next/link";
import { BadgeCheck, Clock, Star, Users, Zap } from "lucide-react";
import SaveJobButton from "@/components/jobs/SaveJobButton";
import JobCardMenu from "@/components/jobs/JobCardMenu";
import { buildJobCardView, type JobCardData } from "@/lib/jobs/card";

type Props = {
  job: JobCardData;
  /** "list" is the full card on /jobs. "carousel" is the compact one on the landing page. */
  variant?: "list" | "carousel";
};

export default function JobCard({ job, variant = "list" }: Props) {
  const isList = variant === "list";
  const view = buildJobCardView(job, { showFullTime: !isList });

  return (
    <article className="border-line bg-surface relative flex h-full flex-col overflow-hidden rounded-2xl border">
      <div className="flex-1 p-4">
        <div className="flex items-start gap-3">
          <span
            aria-hidden
            className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-lg font-semibold text-white"
            style={{ backgroundColor: job.logoColor }}
          >
            {job.companyName.charAt(0)}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-fg truncate text-[17px] font-semibold">
              <Link href={`/jobs/${job.id}`} className="after:absolute after:inset-0">
                {job.title}
              </Link>
            </h3>
            <p className="text-subtle mt-0.5 flex items-center gap-1.5 text-[15px]">
              <span className="truncate">{job.companyName}</span>
              {job.verified && (
                <>
                  <BadgeCheck size={15} className="text-info shrink-0" aria-hidden />
                  <span className="sr-only">Verified employer</span>
                </>
              )}
              {job.rating != null && (
                <span className="text-fg flex shrink-0 items-center gap-0.5">
                  <Star size={13} className="fill-star text-star" aria-hidden />
                  <span className="sr-only">Rated</span>
                  {Number.isInteger(job.rating) ? job.rating : job.rating.toFixed(1)}
                </span>
              )}
            </p>
          </div>
          <div className="-mr-1 flex shrink-0 items-center">
            <SaveJobButton jobId={job.id} title={job.title} />
            {isList && (
              <JobCardMenu jobId={job.id} title={job.title} companyName={job.companyName} />
            )}
          </div>
        </div>

        <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
          {view.pay ? (
            <>
              <span className="text-fg text-2xl font-bold tracking-tight">{view.pay.primary}</span>
              {view.pay.unit && <span className="text-subtle text-[15px]">{view.pay.unit}</span>}
              {isList && view.pay.secondary && (
                <span className="text-subtle text-sm">{view.pay.secondary}</span>
              )}
            </>
          ) : (
            <span className="text-subtle text-[17px] font-semibold">{view.noPayLabel}</span>
          )}
        </p>

        <p className="text-fg/80 mt-2 text-[15px]">{view.meta}</p>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px]">
          {view.signal?.kind === "new" && (
            <span className="text-accent flex items-center gap-1.5 font-medium">
              <Zap size={15} aria-hidden />
              {view.signal.label}
            </span>
          )}
          {view.signal?.kind === "reply" && isList && (
            <span className="text-success flex items-center gap-1.5 font-medium">
              <Clock size={15} aria-hidden />
              {view.signal.label}
            </span>
          )}
          <span className="text-subtle flex items-center gap-1.5">
            <Users size={15} aria-hidden />
            {view.applicantsLabel}
          </span>
        </div>
      </div>

      <div className="border-line bg-canvas flex items-center justify-between gap-3 border-t px-4 py-3">
        <span className="flex min-w-0 items-center gap-2.5">
          <BadgeCheck size={18} className="text-accent shrink-0" aria-hidden />
          <span className="min-w-0">
            <span className="text-fg block text-[15px] font-semibold">{view.levelLabel}</span>
            {isList && (
              <span className="text-subtle block truncate text-sm">{view.qualifyLabel}</span>
            )}
          </span>
        </span>
        <span className="text-subtle shrink-0 text-[15px]">{view.postedLabel}</span>
      </div>
    </article>
  );
}
