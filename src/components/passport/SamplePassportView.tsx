import { Suspense } from "react";
import Link from "@/components/ui/Link";
import PassportPanel from "@/components/passport/PassportPanel";
import { AddSkillRow, LevelsGuide, PassportFacts } from "@/components/passport/PassportDetails";
import { buildSamplePassport } from "@/lib/passport/sample";
import { signInHref } from "@/lib/auth/next-path";
import { jobsCoveredByLevel } from "@/lib/services/passport-coverage";
import { getPublishedCmsConfig } from "@/lib/services/cms";

async function CoverageFacts({
  hunterId,
  level,
  score,
}: {
  hunterId: string;
  level: number;
  score: number;
}) {
  const { covered, total } = await jobsCoveredByLevel(level);
  return (
    <PassportFacts
      rows={[
        { label: "Passport ID", value: hunterId },
        { label: "Level", value: `Level ${level} · ${score}%` },
        { label: "Jobs it covers", value: `${covered} of ${total}` },
      ]}
    />
  );
}

export default async function SamplePassportView() {
  const cms = await getPublishedCmsConfig();
  const passport = buildSamplePassport(cms.rules);
  const copy = cms.content.passport;
  const getYours = signInHref("/passport");

  return (
    <>
      {/* Phones: the whole passport first, on one screen; the words about it follow. */}
      <div className="flex flex-col">
        <div className="order-2 md:order-1">
          <div className="mt-6 flex items-center gap-3 md:mt-4">
            <h1 className="text-fg text-[32px] font-bold tracking-tight">{copy.sampleHeading}</h1>
            <span className="bg-accent-soft text-accent rounded-full px-3 py-1 text-[13px] font-semibold">
              {copy.sampleBadge}
            </span>
          </div>
          <p className="text-subtle mt-1 text-[15px] leading-relaxed">{copy.sampleSubtitle}</p>
        </div>
        <div className="order-1 mt-3 md:order-2 md:mt-6">
          <PassportPanel passport={passport} sample levels={cms.levels} fitScreen />
        </div>
      </div>

      <LevelsGuide current={passport.level} levels={cms.levels} heading={copy.levelsGuideHeading} />
      <AddSkillRow href={getYours} label={copy.addSkillRowLabel} />

      <Suspense
        fallback={<div className="border-line bg-surface mt-4 h-[180px] rounded-2xl border" />}
      >
        <CoverageFacts hunterId={passport.hunterId} level={passport.level} score={passport.score} />
      </Suspense>

      <section className="bg-ink mt-8 rounded-2xl p-5 text-white">
        <p className="text-[19px] font-bold">{copy.sampleCtaTitle}</p>
        <p className="mt-1 text-[15px] leading-relaxed text-white/75">{copy.sampleCtaBody}</p>
        <Link
          href={getYours}
          className="bg-accent mt-4 block rounded-xl py-3.5 text-center text-[16px] font-semibold text-white"
        >
          {copy.sampleCtaButton}
        </Link>
      </section>
    </>
  );
}
