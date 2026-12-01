import Link from "@/components/ui/Link";
import { Briefcase } from "lucide-react";
import JobCard from "@/components/jobs/JobCard";
import type { JobCardData } from "@/lib/jobs/card";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import type { CmsContentConfig, CmsLevelConfig } from "@/lib/cms/types";

export default function FreshJobs({
  jobs,
  copy = DEFAULT_CMS_CONFIG.content.hero,
  levels,
}: {
  jobs: JobCardData[];
  copy?: CmsContentConfig["hero"];
  levels?: readonly CmsLevelConfig[];
}) {
  const hasJobs = jobs.length > 0;

  return (
    <section aria-labelledby="fresh-heading" className="mt-4 md:hidden">
      <div className="flex items-center justify-between px-4">
        <h2 id="fresh-heading" className="text-fg text-[22px] font-bold tracking-tight">
          {copy.freshHeading}
        </h2>
        {hasJobs && (
          <Link
            href="/jobs"
            className="text-accent text-[15px] font-medium underline underline-offset-4"
          >
            {copy.freshSeeAllLabel}
          </Link>
        )}
      </div>

      {hasJobs ? (
        <ul className="mt-4 flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto px-4 pb-2 [&::-webkit-scrollbar]:hidden">
          {jobs.map((job) => (
            <li key={job.id} className="w-[85%] max-w-[340px] shrink-0 snap-start">
              <JobCard job={job} variant="carousel" levels={levels} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="border-line bg-surface mx-4 mt-4 rounded-2xl border p-6 text-center">
          <span className="bg-accent-soft text-accent mx-auto grid h-12 w-12 place-items-center rounded-xl">
            <Briefcase size={22} aria-hidden />
          </span>
          <p className="text-fg mt-3 text-[17px] font-semibold">{copy.freshEmptyTitle}</p>
          <p className="text-subtle mt-1 text-[15px] leading-relaxed">{copy.freshEmptyBody}</p>
          <Link
            href="/qualify/book"
            className="bg-fg text-canvas mt-4 block rounded-xl py-3 text-[15px] font-semibold transition-opacity active:opacity-90"
          >
            {copy.freshEmptyCta}
          </Link>
        </div>
      )}
    </section>
  );
}
