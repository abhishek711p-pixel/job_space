import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { notFound, redirect } from "next/navigation";
import { BadgeCheck, CircleAlert, ExternalLink, Inbox } from "lucide-react";
import ApplyShell from "@/components/apply/ApplyShell";
import FlowAside from "@/components/apply/FlowAside";
import ApplyJobCard from "@/components/apply/ApplyJobCard";
import BuildProfile from "@/components/apply/BuildProfile";
import ApplySteps from "@/components/apply/ApplySteps";
import PassportPanel from "@/components/passport/PassportPanel";
import { requireUser } from "@/lib/auth/session";
import { signInHref } from "@/lib/auth/next-path";
import { passMarkPhrase } from "@/lib/constants";
import { findLevelConfig } from "@/lib/cms/helpers";
import { getPublishedCmsConfig } from "@/lib/services/cms";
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

async function Apply({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { id } = await params;
  const { start, step } = await searchParams;
  const here = `/jobs/${id}/apply`;
  const user = await requireUser(here, { allowUnfinished: true });
  if (!user.name) redirect(signInHref(here));

  const [cms, job, { done: profileDone, ready: readyToApply }, state, applied] = await Promise.all([
    getPublishedCmsConfig(),
    getApplyJob(id),
    applyProfileStatus(user.id),
    getQualifyState(user.id),
    getApplicationForJob(user.id, id),
  ]);
  if (!job) notFound();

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
          <ApplySteps current={2} jobId={job.id} />
        </div>
        <ApplyJobCard job={job} />
        <BuildProfile profileHref={`${here}/profile`} />
      </>
    );
  }

  // A finished profile goes to the Qualify step, where it can still be edited. Only a
  // profile missing what applying needs (expected CTC, notice period) opens the form.
  if (!readyToApply) redirect(`${here}/profile`);
  if (step !== "apply") redirect(`${here}/ready`);

  const { passport } = state;
  if (!passport) {
    const booking = state.upcoming ?? state.awaitingResult;
    redirect(
      booking ? `/qualify/${booking.passCode}?job=${job.id}` : `/qualify/book?job=${job.id}`,
    );
  }

  const fit = jobEligibility(job.level, passport.level, cms.levels);

  if (!fit.eligible) {
    const pending = state.upcoming ?? state.awaitingResult;
    const needInfo = findLevelConfig(cms.levels, fit.need);
    const months = cms.rules.passportValidMonths;
    return (
      <>
        <div className="pt-4">
          <ApplySteps current={4} jobId={job.id} />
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
          {fit.need} and above. A Level {fit.need} round passes with{" "}
          {passMarkPhrase(fit.need, cms.levels)}
          {needInfo.online ? "" : " in a PW centre round"}. Passing upgrades your passport in place,
          with a fresh {months} {months === 1 ? "month" : "months"}.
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

  const slot = pickPassport(await passportSlots(user.id), job.level);
  const sendStep =
    job.applicationMode === "EXTERNAL" ? (
      <section className="border-line bg-surface mt-6 rounded-2xl border p-5">
        <h2 className="text-fg text-[18px] font-semibold">
          Apply on {job.companyName}&apos;s site
        </h2>
        <p className="text-subtle mt-1 text-[15px] leading-relaxed">
          This company takes applications on its own website. Mention your Job ID{" "}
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
        <ApplySteps current={4} jobId={job.id} />
      </div>
      <ApplyJobCard job={job} />
      <span className="bg-success-soft text-success mt-7 hidden h-12 w-12 place-items-center rounded-2xl md:grid">
        <BadgeCheck size={24} aria-hidden />
      </span>
      <h1 className="text-fg mt-6 text-[28px] leading-tight font-bold tracking-tight md:mt-4">
        You can apply to this job
      </h1>
      <p className="text-subtle mt-2 text-[16px] leading-relaxed">
        {job.companyName} takes Level {fit.need} and above. Your passport is Level {fit.have} (
        {passport.score}%), valid to {passport.validTo}.
      </p>
      {sendStep}
      <div className="mx-auto mt-6 max-w-md pb-3">
        <PassportPanel passport={passport} />
      </div>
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
