import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import AccountShell from "@/components/account/AccountShell";
import EmptyState from "@/components/account/EmptyState";
import PassportCard from "@/components/passport/PassportCard";
import PassportActions from "@/components/passport/PassportActions";
import { LevelsGuide, PassportSummary } from "@/components/passport/PassportDetails";
import SamplePassportView from "@/components/passport/SamplePassportView";
import { getSessionUser } from "@/lib/auth/session";
import { getUserPassport } from "@/lib/services/passport";

export const metadata: Metadata = { title: "Passport | Job Space" };

/**
 * Signed out: the sample passport, so people see what they're working towards.
 * Signed in with a round result: their own passport. Signed in without one: first round.
 */
async function Passport() {
  const user = await getSessionUser();
  if (!user) return <SamplePassportView />;

  const passport = await getUserPassport(user.id);
  if (passport) {
    return (
      <>
        <h1 className="text-fg mt-4 text-[32px] font-bold tracking-tight">Passport</h1>
        <div className="mt-6">
          <PassportCard passport={passport} />
        </div>
        <PassportActions hunterId={passport.hunterId} name={passport.name}>
          <PassportCard passport={passport} />
        </PassportActions>
        <PassportSummary passport={passport} />
        <LevelsGuide current={passport.level} />
      </>
    );
  }

  const firstName = user.name?.split(" ")[0];
  return (
    <>
      <h1 className="text-fg mt-4 text-[32px] font-bold tracking-tight">Passport</h1>
      <p className="text-subtle mt-1 text-[15px]">
        {firstName ? `${firstName}, prove` : "Prove"} it once and apply with proof. Your best score
        sets your level.
      </p>
      <EmptyState
        icon={BadgeCheck}
        title="Take your first Qualification round"
        body="One proctored round, online or at a PW centre. Clear it and your passport appears here with your level, scores and skills."
      >
        <p className="text-subtle mt-4 text-sm">Round booking opens soon.</p>
        <Link
          href="/passport/sample"
          className="border-line text-fg hover:bg-canvas mt-4 block rounded-xl border py-3 text-[15px] font-semibold"
        >
          See what a passport looks like
        </Link>
      </EmptyState>
      <LevelsGuide />
    </>
  );
}

export default function PassportPage() {
  return (
    <AccountShell narrow>
      <Passport />
    </AccountShell>
  );
}
