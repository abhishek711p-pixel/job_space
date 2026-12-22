import { jobBookingPath, jobPath } from "@/lib/jobs/paths";
import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import SiteHeader from "@/components/layout/SiteHeader";
import Link from "@/components/ui/Link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  CircleAlert,
  Hourglass,
  UserX,
} from "lucide-react";
import PassportPanel from "@/components/passport/PassportPanel";
import AreaScores from "@/components/qualify/AreaScores";
import ResultWatcher from "@/components/qualify/ResultWatcher";
import { requireUser } from "@/lib/auth/session";
import { signInHref } from "@/lib/auth/next-path";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import { clampCmsLevel, findLevelConfig } from "@/lib/cms/helpers";
import { getApplyJob } from "@/lib/services/apply-job";
import { getApplicationForJob } from "@/lib/services/applications";
import { getFailedRoundCourses } from "@/lib/services/growth";
import RecommendedRoundCourses from "@/components/growth/RecommendedRoundCourses";
import { getRoundResult } from "@/lib/services/qualify";
import { checkOwnResultSoon } from "@/lib/services/lineupx-rounds";
import { joinLabels, resultKind, weakAreas } from "@/lib/qualify/result";
import {
  formatIstDate,
  formatIstDay,
  formatIstTime,
  roundPhase,
  toLevel,
} from "@/lib/qualify/rules";

export const metadata: Metadata = { title: "Your result | Job Space", robots: { index: false } };

type Params = Promise<{ code: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const primary =
  "bg-fg text-canvas flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-[16px] font-semibold";
const secondary =
  "border-line bg-surface text-fg flex h-12 flex-1 items-center justify-center rounded-2xl border px-4 text-[16px] font-semibold sm:flex-none";

function Actions({ children }: { children: ReactNode }) {
  return <div className="mt-6 grid gap-2.5 sm:flex sm:flex-wrap">{children}</div>;
}

function ResultSummary({
  tone,
  icon,
  title,
  details,
  score,
  passMark,
  children,
}: {
  tone: "good" | "bad" | "wait";
  icon: ReactNode;
  title: string;
  details: string;
  score?: number | null;
  passMark: number;
  children: ReactNode;
}) {
  const toneClass = {
    good: "bg-success-soft text-success",
    bad: "bg-danger-soft text-danger",
    wait: "bg-accent-soft text-accent",
  }[tone];

  return (
    <header className="border-line bg-surface mt-4 grid gap-5 rounded-2xl border p-5 sm:p-7">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${toneClass}`}>
          {icon}
        </span>
        <div>
          <p className="text-fg text-sm font-semibold">Qualification result</p>
          <p className="text-subtle mt-0.5 text-[13px]">{details}</p>
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
        <div>
          <h1 className="text-fg text-[28px] leading-tight font-bold tracking-tight sm:text-[32px]">
            {title}
          </h1>
          <p className="text-subtle mt-2 text-[15px] leading-relaxed sm:text-base">{children}</p>
        </div>
        {score != null && (
          <div className="bg-canvas border-line rounded-xl border px-4 py-3 sm:min-w-32">
            <p className="text-subtle text-[13px] font-medium">Overall score</p>
            <p
              className={`text-[30px] leading-tight font-bold tabular-nums ${tone === "good" ? "text-success" : "text-danger"}`}
            >
              {score}%
            </p>
            <p className="text-subtle mt-1 text-[13px]">Pass mark {passMark}%</p>
          </div>
        )}
      </div>
    </header>
  );
}

function ScoreBreakdown({ areas, passMark }: React.ComponentProps<typeof AreaScores>) {
  if (areas.length === 0) return null;
  return (
    <section
      aria-labelledby="areas-heading"
      className="border-line bg-surface mt-5 rounded-2xl border p-5 sm:p-7"
    >
      <h2 id="areas-heading" className="text-fg text-[19px] font-bold">
        Section scores
      </h2>
      <p className="text-subtle mt-1 text-[13px]">
        The marker shows the {passMark}% pass mark for the round.
      </p>
      <div className="mt-5">
        <AreaScores areas={areas} passMark={passMark} />
      </div>
    </section>
  );
}

function BookAgain({ at, jobId }: { at: Date | null; jobId: string | null }) {
  if (at) {
    return (
      <span aria-disabled className={`${primary} opacity-50`}>
        Book again from {formatIstDate(at)}
      </span>
    );
  }
  return (
    <Link href={jobBookingPath(jobId ? { id: jobId } : null)} className={primary}>
      Book your next round
    </Link>
  );
}

async function Result({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { code } = await params;
  const rawJob = (await searchParams).job;
  const here = `/qualify/${code}/result`;
  const user = await requireUser(here);
  if (!user.name) redirect(signInHref(here));

  await Promise.race([
    checkOwnResultSoon(user.id, code).catch((err) =>
      console.error(`[lineupx] result check for ${code}:`, err),
    ),
    new Promise((resolve) => setTimeout(resolve, 6_000)),
  ]);
  const [cms, result] = await Promise.all([getPublishedCmsConfig(), getRoundResult(user.id, code)]);
  const target = toLevel(result?.booking.targetLevel, cms.levels) ?? 1;
  const PASS_MARK = findLevelConfig(cms.levels, target).minScore;
  if (!result) notFound();
  const { booking, passport, areas, nextBookableAt } = result;
  const kind = resultKind(booking.status, booking.level);
  if (kind === "cancelled") redirect(`/qualify/${booking.passCode}`);

  const jobId = typeof rawJob === "string" ? rawJob : booking.jobId;
  const job = jobId ? await getApplyJob(jobId) : null;
  const centre = booking.centre;
  const where = centre ? ` at ${centre.name}` : " online";
  const roundDay = formatIstDay(booking.slotAt);
  const details = `${roundDay} ${centre ? centre.name : "Online"} Level ${target} round`;

  if (kind === "cleared") {
    const level = clampCmsLevel(booking.level ?? 1, cms.levels);
    const levelDef = findLevelConfig(cms.levels, level);
    const applied = job && passport ? await getApplicationForJob(user.id, job.id) : null;
    const next = (
      <>
        {job && applied ? (
          <Link href="/applications" className={primary}>
            View application
          </Link>
        ) : job && passport ? (
          <Link href={`${jobPath(job)}/apply?step=apply`} className={primary}>
            Continue to apply
            <ArrowRight size={18} aria-hidden />
          </Link>
        ) : (
          <Link href="/jobs" className={primary}>
            Find jobs for your level
          </Link>
        )}
        {passport && (
          <Link href="/passport" className={secondary}>
            View passport
          </Link>
        )}
      </>
    );
    return (
      <>
        <ResultWatcher resultPath={here} submitted />
        <ResultSummary
          tone="good"
          icon={<BadgeCheck size={22} aria-hidden />}
          title="You cleared the round"
          details={details}
          score={booking.scorePercent}
          passMark={PASS_MARK}
        >
          You earned{" "}<strong className="text-fg">Level {level} {levelDef.name}</strong>.
          {passport && (
            <>
              {" "}
              Your PW Job Passport is valid until {passport.validTo}, with{" "}
              {passport.applicationsLeft} applications left.
            </>
          )}
        </ResultSummary>
        <ScoreBreakdown areas={areas} passMark={PASS_MARK} />

        {passport && (
          <section className="mt-8" aria-labelledby="passport-heading">
            <h2 id="passport-heading" className="text-fg text-[19px] font-bold">
              Your PW Job Passport
            </h2>
            <p className="text-subtle mt-1 text-[15px]">
              Employers see this when you apply. Passport ID {passport.hunterId}.
            </p>
            <div className="mx-auto mt-5 max-w-md pb-4">
              <PassportPanel passport={passport} levels={cms.levels} />
            </div>
          </section>
        )}

        <Actions>{next}</Actions>
      </>
    );
  }

  if (kind === "not_cleared") {
    const weak = weakAreas(areas, PASS_MARK);
    const courses = await getFailedRoundCourses(user.id, booking.id, weak).catch((error) => {
      console.error("[growth] failed to load qualification recommendations", error);
      return [];
    });
    return (
      <>
        <ResultWatcher resultPath={here} submitted />
        <ResultSummary
          tone="bad"
          icon={<CircleAlert size={22} aria-hidden />}
          title="You didn’t clear this time"
          details={details}
          score={booking.scorePercent}
          passMark={PASS_MARK}
        >
          {weak.length > 0 ? (
            <>
              Focus on <strong className="text-fg">{joinLabels(weak)}</strong> before your next try.
            </>
          ) : (
            "Check when you can book your next round below."
          )}
        </ResultSummary>
        <ScoreBreakdown areas={areas} passMark={PASS_MARK} />
        <RecommendedRoundCourses courses={courses} />

        <p className="border-line bg-canvas text-fg mt-4 flex gap-2.5 rounded-xl border p-4 text-[15px] leading-relaxed">
          <CalendarClock size={18} className="text-accent mt-0.5 shrink-0" aria-hidden />
          {nextBookableAt
            ? `You can book your next round from ${formatIstDate(nextBookableAt)}.`
            : "You can book your next round now."}
        </p>

        <Actions>
          <BookAgain at={nextBookableAt} jobId={job?.slug || job?.id || null} />
          <Link href="/jobs" className={secondary}>
            Browse jobs
          </Link>
        </Actions>
      </>
    );
  }

  if (kind === "absent") {
    return (
      <>
        <ResultWatcher resultPath={here} submitted />
        <ResultSummary
          tone="bad"
          icon={<UserX size={22} aria-hidden />}
          title="You missed the round"
          details={details}
          passMark={PASS_MARK}
        >
          You weren&apos;t marked present. This counts as an attempt.
        </ResultSummary>
        <p className="border-line bg-canvas text-fg mt-5 flex gap-2.5 rounded-xl border p-4 text-[15px] leading-relaxed">
          <CalendarClock size={18} className="text-accent mt-0.5 shrink-0" aria-hidden />
          {nextBookableAt
            ? `You can book your next round from ${formatIstDate(nextBookableAt)}.`
            : "You can book your next round now."}
        </p>
        <Actions>
          <BookAgain at={nextBookableAt} jobId={job?.slug || job?.id || null} />
          <Link href="/jobs" className={secondary}>
            Browse jobs
          </Link>
        </Actions>
      </>
    );
  }

  const submitted = booking.scorePercent !== null || booking.resultNote?.startsWith("Submitted:");
  const taken = roundPhase(booking.slotAt, booking.durationMin, new Date()) === "ended";
  return (
    <>
      <ResultWatcher resultPath={here} submitted={Boolean(submitted)} />
      <ResultSummary
        tone="wait"
        icon={<Hourglass size={20} aria-hidden />}
        title={submitted ? "Your test is complete" : "Your result is pending"}
        details={details}
        passMark={PASS_MARK}
      >
        {submitted ? "Your test has been submitted. Your result will go live within 24–48 hours." : taken
          ? "Your result will go live within 24–48 hours after the round. Check back here for your result."
          : `Your round is scheduled for ${formatIstTime(booking.slotAt)} IST${where}. Results go live within 24–48 hours after the round.`}
      </ResultSummary>

      <div className="border-line bg-surface mt-5 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5">
        <span className="min-w-0">
          <span className="text-subtle block text-sm">
            {booking.mode === "CENTRE" ? cms.rules.centreRound.title : cms.rules.onlineRound.title}
          </span>
          <span className="text-fg block font-mono text-[16px] font-bold tracking-wider">
            {booking.passCode}
          </span>
        </span>
        {!submitted && <Link
          href={`/qualify/${booking.passCode}${job ? `?job=${job.slug || job.id}` : ""}`}
          className="text-accent shrink-0 text-[15px] font-semibold"
        >
          Booking pass
        </Link>}
      </div>
    </>
  );
}

export default function ResultPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl px-4 pt-4 pb-24 sm:px-6 sm:pt-8 sm:pb-16">
        <Link
          href="/qualification"
          className="text-subtle hover:text-fg inline-flex min-h-10 items-center gap-2 text-[14px] font-semibold"
        >
          <ArrowLeft size={16} aria-hidden />
          Qualification
        </Link>
        <Suspense
          fallback={
            <div role="status" className="text-subtle mt-4 text-sm">
              Loading your result…
            </div>
          }
        >
          <Result params={params} searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}
