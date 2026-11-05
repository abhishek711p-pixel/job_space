import Link from "next/link";
import { BadgeCheck, Bookmark, Briefcase, Star, Users, Zap } from "lucide-react";
import type { JobCardData } from "@/lib/services/landing";
import {
  experienceLabel,
  formatLpa,
  formatStipend,
  jobTypeLabel,
  postedLabel,
  workModeLabel,
} from "@/lib/format";

function JobCard({ job }: { job: JobCardData }) {
  const isInternship = job.type === "INTERNSHIP";
  const stipend = formatStipend(job.stipendMin, job.stipendMax);
  const salary = formatLpa(job.salaryMin, job.salaryMax);

  const meta = [
    job.workMode === "REMOTE" ? "Remote" : `${job.city} · ${workModeLabel(job.workMode)}`,
    experienceLabel(job.fresher, job.expMin, job.expMax),
    jobTypeLabel(job.type),
  ];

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
                  {job.rating.toFixed(1)}
                </span>
              )}
            </p>
          </div>
          <Link
            href={`/signin?next=/jobs/${job.id}`}
            aria-label={`Sign in to save ${job.title}`}
            className="text-subtle hover:bg-canvas hover:text-fg relative z-10 grid h-9 w-9 place-items-center rounded-full transition-colors"
          >
            <Bookmark size={18} aria-hidden />
          </Link>
        </div>

        <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
          {isInternship && stipend ? (
            <>
              <span className="text-fg text-2xl font-bold tracking-tight">{stipend}</span>
              <span className="text-subtle text-[15px]">/mo</span>
              {salary && <span className="text-subtle text-sm">{salary}</span>}
            </>
          ) : (
            salary && <span className="text-fg text-2xl font-bold tracking-tight">{salary}</span>
          )}
        </p>

        <p className="text-fg/80 mt-2 text-[15px]">{meta.join(" · ")}</p>

        <div className="mt-3 flex items-center gap-4 text-[15px]">
          {job.postedDaysAgo === 0 && (
            <span className="text-accent flex items-center gap-1.5 font-medium">
              <Zap size={15} aria-hidden />
              New today
            </span>
          )}
          <span className="text-subtle flex items-center gap-1.5">
            <Users size={15} aria-hidden />
            {job.applicants} applied
          </span>
        </div>
      </div>

      <div className="border-line bg-canvas flex items-center justify-between border-t px-4 py-3 text-[15px]">
        <span className="text-fg flex items-center gap-2 font-semibold">
          <BadgeCheck size={18} className="text-accent" aria-hidden />
          Level {job.level} job
        </span>
        <span className="text-subtle">{postedLabel(job.postedDaysAgo)}</span>
      </div>
    </article>
  );
}

export default function FreshJobs({ jobs }: { jobs: JobCardData[] }) {
  const hasJobs = jobs.length > 0;

  return (
    <section aria-labelledby="fresh-heading" className="mt-4 md:hidden">
      <div className="flex items-center justify-between px-4">
        <h2 id="fresh-heading" className="text-fg text-[22px] font-bold tracking-tight">
          Fresh for you
        </h2>
        {hasJobs && (
          <Link
            href="/jobs"
            className="text-accent text-[15px] font-medium underline underline-offset-4"
          >
            See all
          </Link>
        )}
      </div>

      {hasJobs ? (
        <ul className="mt-4 flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto px-4 pb-2 [&::-webkit-scrollbar]:hidden">
          {jobs.map((job) => (
            <li key={job.id} className="w-[85%] max-w-[340px] shrink-0 snap-start">
              <JobCard job={job} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="border-line bg-surface mx-4 mt-4 rounded-2xl border p-6 text-center">
          <span className="bg-accent-soft text-accent mx-auto grid h-12 w-12 place-items-center rounded-xl">
            <Briefcase size={22} aria-hidden />
          </span>
          <p className="text-fg mt-3 text-[17px] font-semibold">
            New openings land here every week
          </p>
          <p className="text-subtle mt-1 text-[15px] leading-relaxed">
            Verified companies are adding jobs. Set an alert and we&apos;ll tell you first.
          </p>
          <Link
            href="/signin?next=/alerts"
            className="bg-fg text-canvas mt-4 block rounded-xl py-3 text-[15px] font-semibold transition-opacity active:opacity-90"
          >
            Get job alerts
          </Link>
        </div>
      )}
    </section>
  );
}
