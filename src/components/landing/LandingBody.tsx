import {
  Faq,
  FinalCta,
  HiringCard,
  JobsPreview,
  LevelsTable,
  ValueProps,
} from "@/components/recruiters/sections";
import StepThrough from "@/components/recruiters/StepThrough";
import PassportShowcase from "@/components/recruiters/PassportShowcase";
import TryIt from "@/components/recruiters/TryIt";
import type { JobCardData } from "@/lib/jobs/card";

const COLUMN = "mx-auto max-w-6xl px-4 md:px-6";

/**
 * Everything below the hero on the long landing page: the desktop home and the
 * For recruiters page share it, so the two never drift apart.
 */
export default function LandingBody({ jobs, total }: { jobs: JobCardData[]; total: number }) {
  return (
    <>
      <div className={COLUMN}>
        <JobsPreview jobs={jobs} total={total} />
        <ValueProps />
        <StepThrough />
      </div>
      <PassportShowcase />
      <div className={COLUMN}>
        <LevelsTable />
        <TryIt />
        <HiringCard />
        <Faq />
        <FinalCta total={total} />
      </div>
    </>
  );
}
