import { jobPath } from "@/lib/jobs/paths";
import Link from "@/components/ui/Link";
import ApplyLink from "@/components/jobs/ApplyLink";
import { BadgeCheck, Clock, Star, Zap } from "lucide-react";
import AppliedSignal from "@/components/jobs/AppliedSignal";
import SaveJobButton from "@/components/jobs/SaveJobButton";
import InfoTip from "@/components/ui/InfoTip";
import CompanyLogo from "@/components/jobs/CompanyLogo";
import JobCardMenu from "@/components/jobs/JobCardMenu";
import { buildJobCardView, type JobCardData } from "@/lib/jobs/card";
import type { CmsLevelConfig } from "@/lib/cms/types";

type Props = {
  job: JobCardData;
  variant?: "list" | "carousel";
  levels?: readonly CmsLevelConfig[];
};

export default function JobCard({ job, variant = "list", levels }: Props) {
  const isList = variant === "list";
  const view = buildJobCardView(job, { showFullTime: !isList, levels });
  const wide = isList ? "md:grid md:grid-cols-[minmax(0,1fr)_230px]" : "";

  const pay = view.pay ? (
    <>
      <span className="text-fg text-2xl font-bold tracking-tight">{view.pay.primary}</span>
      {view.pay.unit && <span className="text-subtle text-[15px]">{view.pay.unit}</span>}
      {isList && view.pay.secondary && (
        <span className="text-subtle text-sm">{view.pay.secondary}</span>
      )}
    </>
  ) : (
    <span className="text-subtle text-[17px] font-semibold">{view.noPayLabel}</span>
  );

  return (
    <article
      className={`border-line bg-surface relative flex h-full flex-col overflow-hidden rounded-2xl border transition-shadow ${wide} ${
        isList ? "md:hover:border-accent/40 md:hover:shadow-md" : ""
      }`}
    >
      <div className={`flex-1 p-4 ${isList ? "md:p-6" : ""}`}>
        <div className="flex items-start gap-3">
          <CompanyLogo name={job.companyName} color={job.logoColor} logoUrl={job.logoUrl} />
          <div className="min-w-0 flex-1">
            <h3 className="text-fg truncate text-[17px] font-semibold">
              <Link href={jobPath(job)} className="after:absolute after:inset-0">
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
              {isList && (
                <span className="text-subtle hidden shrink-0 md:inline">· {view.postedLabel}</span>
              )}
            </p>
          </div>
          <div className="-mr-1 flex shrink-0 items-center">
            <span className={isList ? "md:hidden" : ""}>
              <SaveJobButton jobId={job.id} title={job.title} />
            </span>
            {isList && (
              <JobCardMenu href={jobPath(job)} title={job.title} companyName={job.companyName} />
            )}
          </div>
        </div>

        <p className={`mt-4 flex flex-wrap items-baseline gap-x-2 ${isList ? "md:hidden" : ""}`}>
          {pay}
        </p>

        <p className={`text-fg/80 mt-2 text-[15px] ${isList ? "md:mt-4" : ""}`}>{view.meta}</p>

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
          <AppliedSignal jobId={job.id} applicantsLabel={view.applicantsLabel} />
        </div>
      </div>

      <div
        className={`border-line bg-canvas flex items-center justify-between gap-3 border-t px-4 py-3 ${
          isList ? "md:hidden" : ""
        }`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <BadgeCheck size={18} className="text-accent shrink-0" aria-hidden />
          <span className="min-w-0">
            <span className="text-fg flex items-center gap-1 text-[15px] font-semibold">
              {view.levelLabel}
              <InfoTip field="passport" context={view.passportInfo} />
            </span>
            {isList && (
              <span className="text-subtle block truncate text-sm">{view.qualifyLabel}</span>
            )}
          </span>
        </span>
        <span className="text-subtle shrink-0 text-[15px]">{view.postedLabel}</span>
      </div>

      {isList && (
        <div className="border-line bg-canvas/50 hidden flex-col justify-between gap-4 border-l border-dashed p-5 md:flex">
          <div>
            <p className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">{pay}</p>
            <div className="bg-accent-soft mt-4 flex items-start gap-2 rounded-xl p-3">
              <BadgeCheck size={18} className="text-accent mt-0.5 shrink-0" aria-hidden />
              <span className="min-w-0 text-[13px] leading-snug">
                <span className="text-fg flex items-center gap-1 font-semibold">
                  {view.levelLabel}
                  <InfoTip field="passport" context={view.passportInfo} />
                </span>
                <span className="text-subtle">{view.qualifyLabel}</span>
              </span>
            </div>
          </div>
          <div className="relative z-10 flex items-center gap-2">
            <span className="border-line bg-surface grid shrink-0 place-items-center rounded-xl border">
              <SaveJobButton jobId={job.id} title={job.title} />
            </span>
            <ApplyLink
              href={`${jobPath(job)}/apply`}
              className="bg-accent flex-1 rounded-xl py-2.5 text-center text-[15px] font-semibold text-white transition hover:brightness-95"
            >
              Apply
            </ApplyLink>
          </div>
        </div>
      )}
    </article>
  );
}
