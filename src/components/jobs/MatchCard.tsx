import { jobPath } from "@/lib/jobs/paths";
import Link from "@/components/ui/Link";
import InfoTip from "@/components/ui/InfoTip";
import { BadgeCheck, Check, CircleArrowRight } from "lucide-react";
import CompanyLogo from "@/components/jobs/CompanyLogo";
import SaveJobButton from "@/components/jobs/SaveJobButton";
import { buildJobCardView } from "@/lib/jobs/card";
import type { RecommendedJob } from "@/lib/services/recommendations";

const BADGE = {
  strong: "bg-success-soft text-success",
  good: "bg-accent-soft text-accent",
  fair: "bg-canvas text-subtle border-line border",
} as const;

export default function MatchCard({ item }: { item: RecommendedJob }) {
  const { job, match } = item;
  const view = buildJobCardView(job, { showFullTime: false });
  const pay = view.pay ? `${view.pay.primary}${view.pay.unit ?? ""}` : view.noPayLabel;

  return (
    <article className="border-line bg-surface md:hover:border-accent/40 relative flex h-full flex-col rounded-2xl border p-4 transition-shadow md:hover:shadow-md">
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
          </p>
        </div>
        <span className="relative z-10 -mr-1 shrink-0">
          <SaveJobButton jobId={job.id} title={job.title} />
        </span>
      </div>

      <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
        <span
          className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${BADGE[match.strength]}`}
        >
          {match.label}
        </span>
        <span className="text-fg text-[15px] font-semibold">{pay}</span>
      </p>
      <p className="text-fg/80 mt-1.5 text-[15px]">{view.meta}</p>

      <ul className="mt-3 space-y-1.5 text-[14px]">
        {match.reasons.map((reason) => (
          <li key={reason.text} className="text-subtle flex items-start gap-2">
            {reason.need ? (
              <CircleArrowRight size={15} className="text-accent mt-0.5 shrink-0" aria-hidden />
            ) : (
              <Check size={15} className="text-success mt-0.5 shrink-0" aria-hidden />
            )}
            <span className="min-w-0">
              {reason.text}
              {reason.passportLevel && (
                <InfoTip
                  field="passport"
                  context={{ level: reason.passportLevel }}
                  className="ml-0.5"
                />
              )}
            </span>
          </li>
        ))}
      </ul>
    </article>
  );
}
