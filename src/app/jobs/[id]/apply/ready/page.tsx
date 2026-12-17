import { jobPath, jobBookingPath, withQuery } from "@/lib/jobs/paths";
import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { ArrowRight, Check, Minus, Pencil } from "lucide-react";
import ApplyShell from "@/components/apply/ApplyShell";
import FlowAside from "@/components/apply/FlowAside";
import ApplyJobCard from "@/components/apply/ApplyJobCard";
import ApplySteps from "@/components/apply/ApplySteps";
import MissingPreferences from "@/components/apply/MissingPreferences";
import { requireUser } from "@/lib/auth/session";
import { signInHref } from "@/lib/auth/next-path";
import { getApplyJob } from "@/lib/services/apply-job";
import { getProfileState } from "@/lib/services/profile";
import { getQualifyState } from "@/lib/services/qualify";
import { skillFit } from "@/lib/profile/strength";
import { formatIstDate, roundFormatFor } from "@/lib/qualify/rules";
import { getPublishedCmsConfig } from "@/lib/services/cms";

export const metadata: Metadata = { title: "Profile ready | Job Space", robots: { index: false } };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
type Params = Promise<{ id: string }>;

async function Ready({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { id } = await params;
  const job = await getApplyJob(id);
  if (!job) notFound();
  if (job.slug && id !== job.slug)
    permanentRedirect(withQuery(`${jobPath(job)}/apply/ready`, await searchParams));
  const here = `/jobs/${id}/apply/ready`;
  const user = await requireUser(here, { allowUnfinished: true });
  if (!user.name) redirect(signInHref(here));

  const [cms, profile, state] = await Promise.all([
    getPublishedCmsConfig(),
    getProfileState(user),
    getQualifyState(user.id),
  ]);
  // No profile yet: the resume upload builds it. A finished profile stays here, on step 3,
  // even when it lacks expected CTC or notice period; those are asked for below.
  if (!profile.completedAt) redirect(`/jobs/${id}/apply`);
  const missing = {
    expectedCtc: profile.draft.expectedCtcLpa == null,
    noticePeriod: !profile.draft.noticePeriod,
  };
  const needsPreferences = missing.expectedCtc || missing.noticePeriod;

  const booking = state.upcoming ?? state.awaitingResult;
  if (booking) redirect(`/qualify/${booking.passCode}?job=${id}`);

  const formatMap = roundFormatFor(cms.rules, cms.levels);
  const onlineList = cms.levels
    .filter((l) => l.online)
    .map((l) => `Level ${l.level}`)
    .join(", ");
  const centreList = cms.levels
    .filter((l) => !l.online)
    .map((l) => `Level ${l.level}`)
    .join(", ");

  const d = profile.draft;
  const fit = skillFit(job.skills.slice(0, 6), d.skills);
  const first = user.name.split(" ")[0];

  return (
    <>
      <div className="pt-4">
        <ApplySteps current={3} jobId={job.slug || job.id} />
      </div>
      <ApplyJobCard job={job} />

      <span className="bg-success-soft text-success mt-7 hidden h-12 w-12 place-items-center rounded-2xl md:grid">
        <Check size={24} strokeWidth={2.5} aria-hidden />
      </span>
      <h1 className="text-fg mt-6 text-[28px] leading-tight font-bold tracking-tight md:mt-4">
        Your profile is ready, {first}
      </h1>
      <p className="text-subtle mt-2 text-[16px] leading-relaxed">
        Saved. You won&apos;t fill it in again.
      </p>

      <section className="border-line bg-surface mt-6 rounded-2xl border p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-fg min-w-0 truncate text-[18px] font-bold">{d.name}</p>
          <Link
            href={`/jobs/${id}/apply/profile`}
            className="border-line text-fg hover:bg-canvas flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold"
          >
            <Pencil size={14} aria-hidden />
            Edit
          </Link>
        </div>

        {fit.total > 0 && (
          <div className="border-line mt-4 border-t pt-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-fg text-sm font-semibold">Skills for this role</p>
              <p className="text-subtle text-sm tabular-nums">
                {fit.matched.length} of {fit.total} matched
              </p>
            </div>
            {/* Green only for a skill the profile really has; grey for one it lacks. */}
            <ul
              className="mt-3 flex flex-wrap gap-2"
              aria-label={`Skills ${job.companyName} asks for`}
            >
              {fit.matched.map((skill) => (
                <li
                  key={skill}
                  className="border-success/25 bg-success-soft text-success inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold"
                >
                  <Check size={14} strokeWidth={2.5} className="shrink-0" aria-hidden />
                  <span className="truncate">{skill}</span>
                  <span className="sr-only">, matched</span>
                </li>
              ))}
              {fit.missing.map((skill) => (
                <li
                  key={skill}
                  className="border-line bg-canvas text-subtle inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium"
                >
                  <Minus size={14} className="shrink-0" aria-hidden />
                  <span className="truncate">{skill}</span>
                  <span className="sr-only">, not matched</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {needsPreferences ? (
        <MissingPreferences
          askExpectedCtc={missing.expectedCtc}
          askNoticePeriod={missing.noticePeriod}
          companyName={job.companyName}
        />
      ) : state.passport ? (
        <a
          href={`/jobs/${id}/apply?step=apply`}
          className="bg-accent mt-4 flex items-center justify-center gap-2 rounded-2xl py-3.5 text-[16px] font-semibold text-white transition hover:brightness-95"
        >
          Continue to apply
          <ArrowRight size={18} aria-hidden />
        </a>
      ) : (
        <section className="bg-ink mt-4 rounded-2xl p-5 text-white">
          <p className="text-sm font-semibold tracking-wide text-white/60 uppercase">
            Next step 3 of 4
          </p>
          <p className="mt-2 text-[22px] leading-tight font-bold">Take your Qualification round</p>
          <p className="mt-2 text-[15px] leading-relaxed text-white/75">
            One proctored round at this job&apos;s level.{" "}
            {onlineList
              ? `Take it online from home for ${onlineList} (${formatMap.ONLINE.minutes} min), or at a PW centre for any level (${formatMap.CENTRE.minutes} min).`
              : `All levels are taken at a PW centre (${formatMap.CENTRE.minutes} min).`}{" "}
            {centreList ? `${centreList} is centre only.` : ""}
          </p>
          {state.nextBookableAt ? (
            <p className="mt-5 text-[15px]">
              You can book your next round from {formatIstDate(state.nextBookableAt)}.
            </p>
          ) : (
            <Link
              href={jobBookingPath(job)}
              className="bg-accent mt-5 flex items-center justify-center gap-2 rounded-xl py-3.5 text-[16px] font-semibold text-white"
            >
              Book the round
              <ArrowRight size={18} aria-hidden />
            </Link>
          )}
        </section>
      )}
    </>
  );
}

export default function ReadyPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  return (
    <ApplyShell
      aside={<FlowAside kind="book" params={params} />}
      backTo={params.then(({ id }) => `/jobs/${id}`)}
    >
      <Ready params={params} searchParams={searchParams} />
    </ApplyShell>
  );
}
