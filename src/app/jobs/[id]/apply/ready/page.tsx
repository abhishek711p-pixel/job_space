import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight, Check, MapPin, Minus, Pencil } from "lucide-react";
import ApplyShell from "@/components/apply/ApplyShell";
import FlowAside from "@/components/apply/FlowAside";
import ApplyJobCard from "@/components/apply/ApplyJobCard";
import ApplySteps from "@/components/apply/ApplySteps";
import { requireUser } from "@/lib/auth/session";
import { signInHref } from "@/lib/auth/next-path";
import { getApplyJob } from "@/lib/services/apply-job";
import { getProfileState } from "@/lib/services/profile";
import { getQualifyState } from "@/lib/services/qualify";
import { noticeLabel, profileStrength, skillFit } from "@/lib/profile/strength";
import { roundFormatFor } from "@/lib/qualify/rules";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import { WORK_MODE_LABELS } from "@/lib/constants";

export const metadata: Metadata = { title: "Profile ready | Job Space", robots: { index: false } };

type Params = Promise<{ id: string }>;

async function Ready({ params }: { params: Params }) {
  const { id } = await params;
  const here = `/jobs/${id}/apply/ready`;
  const user = await requireUser(here, { allowUnfinished: true });
  if (!user.name) redirect(signInHref(here));

  const [cms, job, profile, state] = await Promise.all([
    getPublishedCmsConfig(),
    getApplyJob(id),
    getProfileState(user),
    getQualifyState(user.id),
  ]);
  if (!job) notFound();
  if (!profile.completedAt || profile.draft.expectedCtcLpa == null || !profile.draft.noticePeriod) {
    redirect(`/jobs/${id}/apply/profile`);
  }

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
  const strength = profileStrength(d, profile.hasResume, true);
  const fit = skillFit(job.skills.slice(0, 6), d.skills);
  const first = user.name.split(" ")[0];
  const facts = [
    d.totalExpYears === 0
      ? "Fresher"
      : d.totalExpYears
        ? `${d.totalExpYears} ${d.totalExpYears === 1 ? "year" : "years"} experience`
        : "",
    d.expectedCtcLpa ? `Expects ₹${d.expectedCtcLpa} LPA` : "",
    d.noticePeriod ? `Notice: ${noticeLabel(d.noticePeriod)}` : "",
    d.workModes.map((m) => WORK_MODE_LABELS[m]).join(", "),
  ].filter(Boolean);

  return (
    <>
      <div className="pt-4">
        <ApplySteps current={3} jobId={job.id} />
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
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-fg text-[18px] font-bold">{d.name}</p>
            {d.city && (
              <p className="text-subtle mt-0.5 flex items-center gap-1 text-[15px]">
                <MapPin size={14} aria-hidden />
                {d.city}
              </p>
            )}
          </div>
          <Link
            href={`/jobs/${id}/apply/profile`}
            className="border-line text-fg hover:bg-canvas flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold"
          >
            <Pencil size={14} aria-hidden />
            Edit
          </Link>
        </div>

        <ul className="mt-4 space-y-1.5">
          {facts.map((fact) => (
            <li key={fact} className="text-fg text-[15px]">
              {fact}
            </li>
          ))}
        </ul>

        {d.skills.length > 0 && <p className="text-subtle mt-4 text-sm font-medium">Your skills</p>}
        {d.skills.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2" aria-label="Your skills">
            {d.skills.slice(0, 8).map((skill) => (
              <li
                key={skill}
                className="bg-canvas text-fg rounded-full px-3 py-1 text-sm font-medium"
              >
                {skill}
              </li>
            ))}
            {d.skills.length > 8 && (
              <li className="text-subtle px-1 py-1 text-sm">+{d.skills.length - 8} more</li>
            )}
          </ul>
        )}

        <dl className="border-line mt-5 grid grid-cols-2 gap-3 border-t pt-4">
          <div>
            <dt className="text-subtle text-sm">Profile strength</dt>
            <dd className="text-fg text-[20px] font-bold">{strength.percent}%</dd>
          </div>
          {fit.total > 0 && (
            <div>
              <dt className="text-subtle text-sm">Fit for this role</dt>
              <dd className="text-fg text-[20px] font-bold">
                {fit.matched.length} of {fit.total} skills
              </dd>
            </div>
          )}
        </dl>

        {fit.total > 0 && (
          <div className="mt-4">
            <p className="text-subtle text-sm font-medium">{job.companyName} asks for</p>
            {/* Green only for a skill the profile really has; grey for one it lacks. */}
            <ul
              className="mt-2 flex flex-wrap gap-2"
              aria-label={`Skills ${job.companyName} asks for`}
            >
              {fit.matched.map((skill) => (
                <li
                  key={skill}
                  className="bg-success-soft text-success inline-flex max-w-full items-center gap-1.5 rounded-full py-1 pr-3 pl-2.5 text-sm font-semibold"
                >
                  <Check size={14} strokeWidth={2.5} className="shrink-0" aria-hidden />
                  <span className="truncate">{skill}</span>
                  <span className="sr-only">, matched</span>
                </li>
              ))}
              {fit.missing.map((skill) => (
                <li
                  key={skill}
                  className="bg-canvas text-subtle inline-flex max-w-full items-center gap-1.5 rounded-full py-1 pr-3 pl-2.5 text-sm font-medium"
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

      <section className="bg-ink mt-4 rounded-2xl p-5 text-white">
        <p className="text-sm font-semibold tracking-wide text-white/60 uppercase">
          Next · step 3 of 4
        </p>
        {state.passport ? (
          <>
            <p className="mt-2 text-[22px] leading-tight font-bold">Verify your PW Job Passport</p>
            <p className="mt-2 text-[15px] leading-relaxed text-white/75">
              You have a Level {state.passport.level} passport ({state.passport.score}%), valid to{" "}
              {state.passport.validTo}. Continue to apply for {job.title} at {job.companyName}.
            </p>
            <a
              href={`/jobs/${id}/apply?step=apply`}
              className="bg-accent mt-5 flex items-center justify-center gap-2 rounded-xl py-3.5 text-[16px] font-semibold text-white"
            >
              Continue to apply
              <ArrowRight size={18} aria-hidden />
            </a>
          </>
        ) : (
          <>
            <p className="mt-2 text-[22px] leading-tight font-bold">
              Take your Qualification round
            </p>
            <p className="mt-2 text-[15px] leading-relaxed text-white/75">
              One proctored round at this job&apos;s level.{" "}
              {onlineList
                ? `Take it online from home for ${onlineList} (${formatMap.ONLINE.minutes} min), or at a PW centre for any level (${formatMap.CENTRE.minutes} min).`
                : `All levels are taken at a PW centre (${formatMap.CENTRE.minutes} min).`}{" "}
              {centreList ? `${centreList} is centre only.` : ""}
            </p>
            <Link
              href={`/qualify/book?job=${id}`}
              className="bg-accent mt-5 flex items-center justify-center gap-2 rounded-xl py-3.5 text-[16px] font-semibold text-white"
            >
              Book the round
              <ArrowRight size={18} aria-hidden />
            </Link>
          </>
        )}
      </section>
    </>
  );
}

export default function ReadyPage({ params }: { params: Params }) {
  return (
    <ApplyShell aside={<FlowAside kind="book" params={params} />}>
      <Ready params={params} />
    </ApplyShell>
  );
}
