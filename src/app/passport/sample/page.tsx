import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import MobileHeader from "@/components/layout/MobileHeader";
import BottomNav from "@/components/layout/BottomNav";
import PassportCard from "@/components/passport/PassportCard";
import PassportActions from "@/components/passport/PassportActions";
import {
  AddSkillRow,
  LevelsGuide,
  PassportFacts,
  PassportSummary,
} from "@/components/passport/PassportDetails";
import { SAMPLE_PASSPORT } from "@/lib/passport/sample";
import { jobsCoveredByLevel } from "@/lib/services/passport-coverage";

export const metadata: Metadata = {
  title: "What a PW JOB Passport looks like | Job Space",
  description:
    "One proctored Qualification round sets your level. Your passport shows employers your scores and skills.",
};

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

export default function SamplePassportPage() {
  const passport = SAMPLE_PASSPORT;
  return (
    <>
      <MobileHeader />
      <main className="mx-auto max-w-md px-4 pb-32">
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
        <AddSkillRow href="/passport" />

        <Suspense
          fallback={<div className="border-line bg-surface mt-4 h-[180px] rounded-2xl border" />}
        >
          <CoverageFacts />
        </Suspense>

        <section className="bg-ink mt-8 rounded-2xl p-5 text-white">
          <p className="text-[19px] font-bold">Get your own passport</p>
          <p className="mt-1 text-[15px] leading-relaxed text-white/75">
            Take one proctored round, online or at a PW centre. Your best score sets your level.
          </p>
          <Link
            href="/passport"
            className="bg-accent mt-4 block rounded-xl py-3.5 text-center text-[16px] font-semibold text-white"
          >
            Get started
          </Link>
        </section>
      </main>
      <BottomNav />
    </>
  );
}
