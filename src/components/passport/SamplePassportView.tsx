import { Suspense } from "react";
import Link from "@/components/ui/Link";
import PassportCard from "@/components/passport/PassportCard";
import PassportActions from "@/components/passport/PassportActions";
import {
  AddSkillRow,
  LevelsGuide,
  PassportFacts,
  PassportSummary,
} from "@/components/passport/PassportDetails";
import { SAMPLE_PASSPORT } from "@/lib/passport/sample";
import { signInHref } from "@/lib/auth/next-path";
import { jobsCoveredByLevel } from "@/lib/services/passport-coverage";

async function CoverageFacts() {
  const passport = SAMPLE_PASSPORT;
  const { covered, total } = await jobsCoveredByLevel(passport.level);
  return (
    <PassportFacts
      rows={[
        { label: "Hunter ID", value: passport.hunterId },
        { label: "Level", value: `Level ${passport.level} · ${passport.score}%` },
        { label: "Jobs it covers", value: `${covered} of ${total}` },
      ]}
    />
  );
}

/**
 * The sample PW JOB Passport. Shown on /passport/sample and on the Passport tab
 * for anyone who isn't signed in.
 */
export default function SamplePassportView() {
  const passport = SAMPLE_PASSPORT;
  const getYours = signInHref("/passport");

  return (
    <>
      <div className="mt-4 flex items-center gap-3">
        <h1 className="text-fg text-[32px] font-bold tracking-tight">Passport</h1>
        <span className="bg-accent-soft text-accent rounded-full px-3 py-1 text-[13px] font-semibold">
          Sample
        </span>
      </div>
      <p className="text-subtle mt-1 text-[15px] leading-relaxed">
        This is what you get after one Qualification round. Employers see your level, scores and
        skills, not just a resume.
      </p>

      <div className="mt-6">
        <PassportCard passport={passport} sample />
      </div>

      <PassportActions hunterId={passport.hunterId} name={passport.name} sample>
        <PassportCard passport={passport} sample />
      </PassportActions>

      <PassportSummary passport={passport} />
      <LevelsGuide current={passport.level} />
      <AddSkillRow href={getYours} />

      <Suspense
        fallback={<div className="border-line bg-surface mt-4 h-[180px] rounded-2xl border" />}
      >
        <CoverageFacts />
      </Suspense>

      <section className="bg-ink mt-8 rounded-2xl p-5 text-white">
        <p className="text-[19px] font-bold">Get your own passport</p>
        <p className="mt-1 text-[15px] leading-relaxed text-white/75">
          Sign in, take one proctored round online or at a PW centre, and your best score sets your
          level.
        </p>
        <Link
          href={getYours}
          className="bg-accent mt-4 block rounded-xl py-3.5 text-center text-[16px] font-semibold text-white"
        >
          Sign in to get yours
        </Link>
      </section>
    </>
  );
}
