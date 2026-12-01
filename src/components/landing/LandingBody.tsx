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
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import type { CmsConfig } from "@/lib/cms/types";

const COLUMN = "mx-auto max-w-6xl px-4 md:px-6";

export default function LandingBody({
  jobs,
  total,
  cms = DEFAULT_CMS_CONFIG,
}: {
  jobs: JobCardData[];
  total: number;
  cms?: CmsConfig;
}) {
  return (
    <>
      {/* Space under the hero wave, so the preview box stands on its own. */}
      <div className={`${COLUMN} pt-8 md:pt-12`}>
        <JobsPreview jobs={jobs} total={total} levels={cms.levels} />
        <ValueProps cms={cms} />
        <StepThrough cms={cms} />
      </div>
      <PassportShowcase cms={cms} />
      <div className={COLUMN}>
        <LevelsTable cms={cms} />
        <TryIt cms={cms} />
        <HiringCard cms={cms} />
        <Faq cms={cms} />
        <FinalCta total={total} cms={cms} />
      </div>
    </>
  );
}
