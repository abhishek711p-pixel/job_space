import { jobPath, jobBookingPath, withQuery } from "@/lib/jobs/paths";
import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { CircleAlert, ExternalLink, Inbox } from "lucide-react";
import ApplyShell from "@/components/apply/ApplyShell";
import FlowAside from "@/components/apply/FlowAside";
import ApplyJobCard from "@/components/apply/ApplyJobCard";
import BuildProfile from "@/components/apply/BuildProfile";
import ApplySteps from "@/components/apply/ApplySteps";
import PassportPanel from "@/components/passport/PassportPanel";
import { getSessionUser, requireUser } from "@/lib/auth/session";
import { applySignInBack, signInHref } from "@/lib/auth/next-path";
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
  const job = await getApplyJob(id);
  if (!job) notFound();
  if (job.slug && id !== job.slug)
    permanentRedirect(withQuery(`${jobPath(job)}/apply`, await searchParams));
  const { start, step, from } = await searchParams;
  const here = `/jobs/${id}/apply`;
  // Signed out: sign in and come back to the page the Apply button was tapped on.
  if (!(await getSessionUser())) redirect(signInHref(applySignInBack(id, from)));
  const user = await requireUser(here, { allowUnfinished: true });
  if (!user.name) redirect(signInHref(here));

  const [cms, { done: profileDone, ready: readyToApply }, state, applied] = await Promise.all([
    getPublishedCmsConfig(),
    applyProfileStatus(user.id),
    getQualifyState(user.id),
    getApplicationForJob(user.id, job.id),
  ]);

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
          <ApplySteps current={2} jobId={job.slug || job.id} />
        </div>
        <ApplyJobCard job={job} />
        <BuildProfile profileHref={`${here}/profile`} />
      </>
    );
  }

  // A finished profile always goes to the Qualify step (step 3), never back to the profile
  // form. A profile missing expected CTC or notice period is asked for just those there.
  if (!readyToApply || step !== "apply") redirect(`${here}/ready`);

  const { passport } = state;
  if (!passport) {
    const booking = state.upcoming ?? state.awaitingResult;
    redirect(
      booking ? `/qualify/${booking.passCode}?job=${job.slug || job.id}` : jobBookingPath(job),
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
          <ApplySteps current={4} jobId={job.slug || job.id} />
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
            href={`/qualify/${pending.passCode}?job=${job.slug || job.id}`}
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
            href={jobBookingPath(job)}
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
  const eligibility = `${job.companyName} takes Level ${fit.need} and above. Your Level ${fit.have} passport (${passport.score}%) is valid to ${passport.validTo}.`;
  const sendStep =
    job.applicationMode === "EXTERNAL" ? (
      <section className="mt-7">
        <h1 className="text-fg text-[28px] leading-tight font-bold tracking-tight">
          Apply on {job.companyName}&apos;s site
        </h1>
        <p className="text-subtle mt-2 text-[16px] leading-relaxed">
          {eligibility} This company takes applications on its own website. Mention your Passport ID{" "}
          <span className="text-fg font-semibold">{passport.hunterId}</span> so they can check your
          scores.
        </p>
        {job.externalUrl && (
          <a
            href={job.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-accent mt-5 flex items-center justify-center gap-2 rounded-2xl py-3.5 text-[16px] font-semibold text-white"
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
        eligibility={eligibility}
        applicationsLeft={slot.applicationsTotal - slot.used}
      />
    ) : (
      <section className="mt-7">
        <h1 className="text-fg text-[28px] leading-tight font-bold tracking-tight">
          No applications left
        </h1>
        <p className="text-subtle mt-2 text-[16px] leading-relaxed">
          You&apos;ve used all {passport.applicationsTotal} applications on this passport. A new
          Qualification round gives you fresh applications.
        </p>
        {state.nextBookableAt ? (
          <p className="mt-5 text-[15px]">
            You can book your next round from {formatIstDate(state.nextBookableAt)}.
          </p>
        ) : (
          <Link
            href={jobBookingPath(job)}
            className="bg-fg text-canvas mt-5 block rounded-2xl py-3.5 text-center text-[16px] font-semibold"
          >
            Book a new round
          </Link>
        )}

        <Link
          href="/applications"
          className="border-line text-fg hover:bg-canvas mt-3 block rounded-2xl border py-3.5 text-center text-[16px] font-semibold"
        >
          See your applications
        </Link>
      </section>
    );

  return (
    <>
      <div className="pt-4">
        <ApplySteps current={4} jobId={job.slug || job.id} />
      </div>
      <ApplyJobCard job={job} />
      {sendStep}
      <div className="mx-auto mt-8 max-w-md pb-3">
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
    <ApplyShell
      aside={<FlowAside kind="profile" params={params} />}
      backTo={params.then(({ id }) => `/jobs/${id}`)}
    >
      <Apply params={params} searchParams={searchParams} />
    </ApplyShell>
  );
}
