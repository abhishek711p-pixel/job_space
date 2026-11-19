import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { notFound, redirect } from "next/navigation";
import { BadgeCheck, CircleAlert, ExternalLink, Inbox } from "lucide-react";
import ApplyShell from "@/components/apply/ApplyShell";
import FlowAside from "@/components/apply/FlowAside";
import ApplyJobCard from "@/components/apply/ApplyJobCard";
import BuildProfile from "@/components/apply/BuildProfile";
import ApplySteps from "@/components/apply/ApplySteps";
import PassportCard from "@/components/passport/PassportCard";
import { requireUser } from "@/lib/auth/session";
import { signInHref } from "@/lib/auth/next-path";
import { LEVEL_INFO } from "@/lib/constants";
import { getApplyJob } from "@/lib/services/apply-job";
import { applyProfileStatus } from "@/lib/services/profile";
import { getQualifyState } from "@/lib/services/qualify";
import { jobEligibility } from "@/lib/qualify/eligibility";
import { formatIstDate } from "@/lib/qualify/rules";
import ApplyForm from "@/components/applications/ApplyForm";
import { getApplicationForJob, passportSlots } from "@/lib/services/applications";
import { APPLICATION_STATUS_LABELS, pickPassport } from "@/lib/applications/status";

export const metadata: Metadata = { title: "Apply | Job Space", robots: { index: false } };

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * Where Apply lands:
 * - First time: build the profile (then book the round).
 * - Round booked, no passport yet: the booking pass.
 * - No round booked, no passport: the booking page.
 * - Passport: checked against the job's level.
 */
async function Apply({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { id } = await params;
  const { start } = await searchParams;
  const here = `/jobs/${id}/apply`;
  const user = await requireUser(here, { allowUnfinished: true });
  if (!user.name) redirect(signInHref(here));

  // One round trip instead of four: these don't depend on each other.
  const [job, { done: profileDone, ready: readyToApply }, state, applied] = await Promise.all([
    getApplyJob(id),
    applyProfileStatus(user.id),
    getQualifyState(user.id),
    getApplicationForJob(user.id, id),
  ]);
  if (!job) notFound();

  // Already applied: show where it stands instead of the steps again.
  if (applied) {
    return (
      <>
        <ApplyJobCard job={job} />
        <span className="bg-success-soft text-success mt-7 grid h-12 w-12 place-items-center rounded-2xl">
          <Inbox size={22} aria-hidden />
        </span>
        <h1 className="text-fg mt-4 text-[28px] leading-tight font-bold tracking-tight">
          You applied on {formatIstDate(applied.createdAt)}
        </h1>
        <p className="text-subtle mt-2 text-[16px] leading-relaxed">
          Status:{" "}
          <span className="text-fg font-semibold">{APPLICATION_STATUS_LABELS[applied.status]}</span>
          . Every update shows up in Applied.
        </p>
        <Link
          href="/applications"
          className="bg-fg text-canvas mt-6 block rounded-2xl py-3.5 text-center text-[16px] font-semibold"
        >
          See your applications
        </Link>
        <Link
          href="/jobs"
          className="border-line text-fg hover:bg-canvas mt-3 block rounded-2xl border py-3.5 text-center text-[16px] font-semibold"
        >
          See other jobs
        </Link>
      </>
    );
  }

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

  // Signed up, but the job details (expected CTC, notice period) are asked only now.
  if (!readyToApply) redirect(`${here}/profile?from=edit`);

  const { passport } = state;
  if (!passport) {
    const booking = state.upcoming ?? state.awaitingResult;
    redirect(
      booking ? `/qualify/${booking.passCode}?job=${job.id}` : `/qualify/book?job=${job.id}`,
    );
  }

  const fit = jobEligibility(job.level, passport.level);

  if (!fit.eligible) {
    const pending = state.upcoming ?? state.awaitingResult;
    return (
      <>
        <div className="pt-4">
          <ApplySteps current={4} />
        </div>
        <ApplyJobCard job={job} />
        <span className="bg-accent-soft text-accent mt-7 grid h-12 w-12 place-items-center rounded-2xl">
          <CircleAlert size={22} aria-hidden />
        </span>
        <h1 className="text-fg mt-4 text-[28px] leading-tight font-bold tracking-tight">
          This job needs Level {fit.need}
        </h1>
        <p className="text-subtle mt-2 text-[16px] leading-relaxed">
          Your passport is Level {fit.have} ({passport.score}%). {job.companyName} takes Level{" "}
          {fit.need} and above, which needs {LEVEL_INFO[fit.need].minScore}%
          {fit.need === 3 ? " in a PW centre round" : ""}.
        </p>

        {pending ? (
          <Link
            href={`/qualify/${pending.passCode}?job=${job.id}`}
            className="bg-fg text-canvas mt-6 block rounded-2xl py-3.5 text-center text-[16px] font-semibold"
          >
            View your booked round
          </Link>
        ) : state.nextBookableAt ? (
          <p className="border-line bg-surface text-fg mt-6 rounded-2xl border p-4 text-[15px]">
            You can book your next round from {formatIstDate(state.nextBookableAt)}.
          </p>
        ) : (
          <Link
            href={`/qualify/book?job=${job.id}`}
            className="bg-fg text-canvas mt-6 block rounded-2xl py-3.5 text-center text-[16px] font-semibold"
          >
            Book a round to reach Level {fit.need}
          </Link>
        )}
        <Link
          href="/jobs"
          className="border-line text-fg hover:bg-canvas mt-3 block rounded-2xl border py-3.5 text-center text-[16px] font-semibold"
        >
          See other jobs
        </Link>
      </>
    );
  }

  // Which passport this application would use, and how many it has left.
  const slot = pickPassport(await passportSlots(user.id), job.level);
  const sendStep =
    job.applicationMode === "EXTERNAL" ? (
      <section className="border-line bg-surface mt-6 rounded-2xl border p-5">
        <h2 className="text-fg text-[18px] font-semibold">
          Apply on {job.companyName}&apos;s site
        </h2>
        <p className="text-subtle mt-1 text-[15px] leading-relaxed">
          This company takes applications on its own website. Mention your Hunter ID{" "}
          <span className="text-fg font-semibold">{passport.hunterId}</span> so they can check your
          scores.
        </p>
        {job.externalUrl && (
          <a
            href={job.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-accent mt-4 flex items-center justify-center gap-2 rounded-2xl py-3.5 text-[16px] font-semibold text-white"
          >
            Open the company&apos;s page
            <ExternalLink size={17} aria-hidden />
          </a>
        )}
      </section>
    ) : slot ? (
      <ApplyForm
        jobId={job.id}
        companyName={job.companyName}
        applicationsLeft={slot.applicationsTotal - slot.used}
        applicationsTotal={slot.applicationsTotal}
      />
    ) : (
      <section className="border-line bg-surface mt-6 rounded-2xl border p-5">
        <h2 className="text-fg text-[18px] font-semibold">No applications left</h2>
        <p className="text-subtle mt-1 text-[15px] leading-relaxed">
          You&apos;ve used all {passport.applicationsTotal} applications on this passport. A new
          Qualification round gives you a new passport with fresh applications.
        </p>
        <Link
          href="/applications"
          className="bg-fg text-canvas mt-4 block rounded-2xl py-3.5 text-center text-[16px] font-semibold"
        >
          See your applications
        </Link>
      </section>
    );

  return (
    <>
      <div className="pt-4">
        <ApplySteps current={4} />
      </div>
      <ApplyJobCard job={job} />
      <span className="bg-success-soft text-success mt-7 grid h-12 w-12 place-items-center rounded-2xl">
        <BadgeCheck size={24} aria-hidden />
      </span>
      <h1 className="text-fg mt-4 text-[28px] leading-tight font-bold tracking-tight">
        You can apply to this job
      </h1>
      <p className="text-subtle mt-2 text-[16px] leading-relaxed">
        {job.companyName} takes Level {fit.need} and above. Your passport is Level {fit.have} (
        {passport.score}%), valid to {passport.validTo}.
      </p>
      <div className="mx-auto mt-6 max-w-md pb-3">
        <PassportCard passport={passport} />
      </div>
      {sendStep}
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
    <ApplyShell aside={<FlowAside kind="profile" params={params} />}>
      <Apply params={params} searchParams={searchParams} />
    </ApplyShell>
  );
}
