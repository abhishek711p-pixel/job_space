import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BadgeCheck } from "lucide-react";
import ApplyShell from "@/components/apply/ApplyShell";
import ApplyJobCard from "@/components/apply/ApplyJobCard";
import BuildProfile from "@/components/apply/BuildProfile";
import ApplySteps from "@/components/auth/ApplySteps";
import { requireUser } from "@/lib/auth/session";
import { signInHref } from "@/lib/auth/next-path";
import { getApplyJob } from "@/lib/services/apply-job";
import { isLearnerProfileComplete } from "@/lib/services/profile";
import { getQualifyState } from "@/lib/services/qualify";

export const metadata: Metadata = { title: "Apply | Job Space", robots: { index: false } };

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * The apply journey's front door. It sends each learner to the step they're on:
 * profile, then the Qualification round, then applying with their passport.
 */
async function Apply({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { id } = await params;
  const { start } = await searchParams;
  const here = `/jobs/${id}/apply`;
  const user = await requireUser(here);
  if (!user.name) redirect(signInHref(here));

  const job = await getApplyJob(id);
  if (!job) notFound();

  const profileDone = await isLearnerProfileComplete(user.id);
  if (!profileDone || start === "1") {
    return (
      <>
        <div className="pt-4">
          <ApplySteps current={2} />
        </div>
        <ApplyJobCard job={job} />
        <BuildProfile profileHref={`${here}/profile`} />
      </>
    );
  }

  const state = await getQualifyState(user.id);
  const booking = state.upcoming ?? state.awaitingResult;
  if (booking) redirect(`/qualify/${booking.passCode}?job=${job.id}`);
  if (!state.passport) redirect(`${here}/ready`);

  // Qualified. Sending applications is the next piece being built.
  const passport = state.passport;
  return (
    <>
      <div className="pt-4">
        <ApplySteps current={4} />
      </div>
      <ApplyJobCard job={job} />
      <section className="bg-ink text-ink-fg mt-6 rounded-2xl p-5">
        <p className="flex items-center gap-2 text-sm font-semibold text-white/70">
          <BadgeCheck size={16} aria-hidden />
          Passport {passport.hunterId}
        </p>
        <p className="mt-2 text-[22px] leading-tight font-bold text-white">
          You&apos;re Level {passport.level}, valid to {passport.validTo}
        </p>
        <p className="mt-2 text-[15px] leading-relaxed text-white/75">
          Your profile and passport are ready. Sending the application to {job.companyName} opens
          here soon. Nothing else is needed from you.
        </p>
        <Link
          href="/passport"
          className="bg-accent mt-5 block rounded-xl py-3.5 text-center text-[16px] font-semibold text-white"
        >
          See your passport
        </Link>
      </section>
      <Link
        href={`${here}/profile?from=edit`}
        className="border-line text-fg hover:bg-canvas mt-3 block rounded-2xl border py-3.5 text-center text-[16px] font-semibold"
      >
        Edit profile
      </Link>
    </>
  );
}

export default function ApplyPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  return (
    <ApplyShell>
      <Apply params={params} searchParams={searchParams} />
    </ApplyShell>
  );
}
