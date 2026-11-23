import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  CircleAlert,
  Home,
  Hourglass,
  UserX,
} from "lucide-react";
import ApplyShell from "@/components/apply/ApplyShell";
import FlowAside from "@/components/apply/FlowAside";
import ApplyJobCard from "@/components/apply/ApplyJobCard";
import ApplySteps from "@/components/apply/ApplySteps";
import PassportCard from "@/components/passport/PassportCard";
import AreaScores from "@/components/qualify/AreaScores";
import PrepCourseCard from "@/components/qualify/PrepCourseCard";
import ResultWatcher from "@/components/qualify/ResultWatcher";
import { requireUser } from "@/lib/auth/session";
import { signInHref } from "@/lib/auth/next-path";
import { LEVEL_INFO, type LevelValue } from "@/lib/constants";
import { SAMPLE_PASSPORT } from "@/lib/passport/sample";
import { getApplyJob } from "@/lib/services/apply-job";
import { getApplicationForJob } from "@/lib/services/applications";
import { getRoundResult } from "@/lib/services/qualify";
import { checkOwnResultSoon } from "@/lib/services/lineupx-rounds";
import { joinLabels, resultKind, weakAreas } from "@/lib/qualify/result";
import {
  formatIstDate,
  formatIstDay,
  formatIstTime,
  roundPhase,
  ROUND_FORMAT,
} from "@/lib/qualify/rules";

export const metadata: Metadata = { title: "Your result | Job Space", robots: { index: false } };

type Params = Promise<{ code: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Score needed for Level 1: under it, the round is not cleared. */
const PASS_MARK = LEVEL_INFO[1].minScore;

const primary =
  "bg-fg text-canvas flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl text-[16px] font-semibold";
const secondary =
  "border-line bg-surface text-fg flex h-12 flex-1 items-center justify-center rounded-2xl border text-[16px] font-semibold";

/** Bottom bar on phones, a card under the content on laptops (same as the other steps). */
function Actions({ children }: { children: React.ReactNode }) {
  return (
    <div className="border-line bg-surface/95 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur lg:static lg:mt-8 lg:rounded-2xl lg:border lg:pb-0">
      <div className="mx-auto flex max-w-2xl gap-3 px-4 py-3 lg:max-w-none lg:px-5 lg:py-4">
        {children}
      </div>
    </div>
  );
}

function Badge({ tone, children }: { tone: "good" | "bad" | "wait"; children: React.ReactNode }) {
  const cls =
    tone === "good"
      ? "bg-success-soft text-success"
      : tone === "bad"
        ? "bg-danger-soft text-danger"
        : "bg-accent-soft text-accent";
  return (
    <span className={`mt-7 grid h-12 w-12 place-items-center rounded-2xl ${cls}`}>{children}</span>
  );
}

/** "Book again" now, or the date it opens. */
function BookAgain({ at, jobId }: { at: Date | null; jobId: string | null }) {
  if (at) {
    return (
      <span aria-disabled className={`${primary} opacity-50`}>
        Book again from {formatIstDate(at)}
      </span>
    );
  }
  return (
    <Link href={`/qualify/book${jobId ? `?job=${jobId}` : ""}`} className={primary}>
      Book your next round
    </Link>
  );
}

/**
 * Step 4 of the apply flow. Waiting: "yet to be announced", and the page checks
 * again by itself. Declared: cleared (score, areas, the new passport, apply),
 * not cleared (score, where they fell short, when they can book again) or missed.
 * The booking pass, the start page and My space all send the learner here.
 */
async function Result({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { code } = await params;
  const rawJob = (await searchParams).job;
  const here = `/qualify/${code}/result`;
  const user = await requireUser(here);
  if (!user.name) redirect(signInHref(here));

  // Back from LineupX after submitting: ask for the result now instead of waiting for
  // the scheduled run. Never holds the page for long.
  await Promise.race([
    checkOwnResultSoon(user.id, code).catch((err) =>
      console.error(`[lineupx] result check for ${code}:`, err),
    ),
    new Promise((resolve) => setTimeout(resolve, 6_000)),
  ]);
  const result = await getRoundResult(user.id, code);
  if (!result) notFound();
  const { booking, passport, areas, nextBookableAt } = result;
  const kind = resultKind(booking.status, booking.level);
  if (kind === "cancelled") redirect(`/qualify/${booking.passCode}`);

  const jobId = typeof rawJob === "string" ? rawJob : booking.jobId;
  const job = jobId ? await getApplyJob(jobId) : null;
  const centre = booking.centre;
  const where = centre ? ` at ${centre.name}` : " online";
  const roundDay = formatIstDay(booking.slotAt);

  const header = (
    <>
      <div className="pt-4">
        <ApplySteps current={4} />
      </div>
      {job && <ApplyJobCard job={job} />}
    </>
  );

  if (kind === "cleared" && passport) {
    const level = Math.min(3, Math.max(1, booking.level ?? 1)) as LevelValue;
    // Already applied with this passport: point to the application, not the form again.
    const applied = job ? await getApplicationForJob(user.id, job.id) : null;
    // What to do next: shown under the score on laptops, and in the bottom bar.
    const next = (
      <>
        {job && applied ? (
          <Link href="/applications" className={primary}>
            View application
          </Link>
        ) : job ? (
          <Link href={`/jobs/${job.id}/apply`} className={primary}>
            Continue to apply
            <ArrowRight size={18} aria-hidden />
          </Link>
        ) : (
          <Link href="/jobs" className={primary}>
            Find jobs for your level
          </Link>
        )}
        <Link href="/passport" className={`${secondary} max-w-[40%]`}>
          View passport
        </Link>
      </>
    );
    return (
      <>
        {header}
        <Badge tone="good">
          <BadgeCheck size={24} aria-hidden />
        </Badge>
        <h1 className="text-fg mt-4 text-[28px] leading-tight font-bold tracking-tight">
          You cleared the round
        </h1>
        <p className="text-subtle mt-2 text-[16px] leading-relaxed">
          You scored <span className="text-fg font-semibold">{booking.scorePercent}%</span> and
          earned{" "}
          <span className="text-fg font-semibold">
            Level {level} · {LEVEL_INFO[level].name}
          </span>
          . Your PW JOB Passport is ready, valid till {passport.validTo}, with{" "}
          {passport.applicationsLeft} applications.
        </p>
        <div className="mt-5 hidden max-w-lg gap-3 lg:flex">{next}</div>

        <section
          aria-labelledby="areas-heading"
          className="border-line bg-surface mt-6 rounded-2xl border p-5"
        >
          <h2 id="areas-heading" className="text-fg text-[17px] font-semibold">
            Your scores
          </h2>
          <div className="mt-4">
            <AreaScores areas={areas} passMark={PASS_MARK} />
          </div>
        </section>

        <section className="mt-8" aria-labelledby="passport-heading">
          <h2 id="passport-heading" className="text-fg text-[19px] font-bold">
            Your PW JOB Passport
          </h2>
          <p className="text-subtle mt-1 text-[15px]">
            Employers see this when you apply. Hunter ID {passport.hunterId}.
          </p>
          <div className="mx-auto mt-5 max-w-md pb-4">
            <PassportCard passport={passport} />
          </div>
        </section>

        <Actions>{next}</Actions>
      </>
    );
  }

  if (kind === "not_cleared" || (kind === "cleared" && !passport)) {
    const weak = weakAreas(areas, PASS_MARK);
    return (
      <>
        {header}
        <Badge tone="bad">
          <CircleAlert size={24} aria-hidden />
        </Badge>
        <h1 className="text-fg mt-4 text-[28px] leading-tight font-bold tracking-tight">
          You didn&apos;t clear this time
        </h1>
        <p className="text-subtle mt-2 text-[16px] leading-relaxed">
          You scored <span className="text-fg font-semibold">{booking.scorePercent ?? 0}%</span> in
          the round on {roundDay}. Level 1 needs {PASS_MARK}%.
          {weak.length > 0 && (
            <>
              {" "}
              Work on <span className="text-fg font-semibold">{joinLabels(weak)}</span> before your
              next try.
            </>
          )}
        </p>

        <section
          aria-labelledby="areas-heading"
          className="border-line bg-surface mt-6 rounded-2xl border p-5"
        >
          <h2 id="areas-heading" className="text-fg text-[17px] font-semibold">
            Where you stand
          </h2>
          <p className="text-subtle mt-1 text-[13px]">The line on each bar is the pass mark.</p>
          <div className="mt-4">
            <AreaScores areas={areas} passMark={PASS_MARK} />
          </div>
        </section>

        <p className="border-line bg-canvas text-fg mt-4 flex gap-2.5 rounded-xl border p-4 text-[15px] leading-relaxed">
          <CalendarClock size={18} className="text-accent mt-0.5 shrink-0" aria-hidden />
          {nextBookableAt
            ? `You can book your next round from ${formatIstDate(nextBookableAt)}.`
            : "You can book your next round now."}
        </p>
        <PrepCourseCard />

        <Actions>
          <BookAgain at={nextBookableAt} jobId={job?.id ?? null} />
          <Link href="/jobs" className={`${secondary} max-w-[40%]`}>
            Browse jobs
          </Link>
        </Actions>
      </>
    );
  }

  if (kind === "absent") {
    return (
      <>
        {header}
        <Badge tone="bad">
          <UserX size={24} aria-hidden />
        </Badge>
        <h1 className="text-fg mt-4 text-[28px] leading-tight font-bold tracking-tight">
          You missed the round
        </h1>
        <p className="text-subtle mt-2 text-[16px] leading-relaxed">
          You weren&apos;t marked present for the round on {roundDay}
          {where}. It counts as an attempt, so no passport was issued.
        </p>
        <p className="border-line bg-canvas text-fg mt-5 flex gap-2.5 rounded-xl border p-4 text-[15px] leading-relaxed">
          <CalendarClock size={18} className="text-accent mt-0.5 shrink-0" aria-hidden />
          {nextBookableAt
            ? `You can book your next round from ${formatIstDate(nextBookableAt)}.`
            : "You can book your next round now."}
        </p>
        <Actions>
          <BookAgain at={nextBookableAt} jobId={job?.id ?? null} />
          <Link href="/jobs" className={`${secondary} max-w-[40%]`}>
            Browse jobs
          </Link>
        </Actions>
      </>
    );
  }

  // Waiting for the result.
  const taken = roundPhase(booking.slotAt, booking.durationMin, new Date()) === "ended";
  return (
    <>
      {header}
      {taken && <ResultWatcher />}
      <Badge tone="wait">
        <Hourglass size={22} aria-hidden />
      </Badge>
      <h1 className="text-fg mt-4 text-[28px] leading-tight font-bold tracking-tight">
        Your results are yet to be announced
      </h1>
      <p className="text-subtle mt-2 text-[16px] leading-relaxed">
        {taken
          ? `You took the round on ${roundDay}${where}.`
          : `Your round is on ${roundDay}, ${formatIstTime(booking.slotAt)} IST${where}.`}{" "}
        Results come 3 to 5 working days after the round. This page shows your result as soon as
        it&apos;s out.
      </p>

      <div className="border-line bg-surface mt-5 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5">
        <span className="min-w-0">
          <span className="text-subtle block text-sm">{ROUND_FORMAT[booking.mode].title}</span>
          <span className="text-fg block font-mono text-[16px] font-bold tracking-wider">
            {booking.passCode}
          </span>
        </span>
        <Link
          href={`/qualify/${booking.passCode}${job ? `?job=${job.id}` : ""}`}
          className="text-accent shrink-0 text-[15px] font-semibold"
        >
          Booking pass
        </Link>
      </div>

      <section className="mt-8" aria-labelledby="preview-heading">
        <h2 id="preview-heading" className="text-fg text-[19px] font-bold">
          How your passport will look
        </h2>
        <p className="text-subtle mt-1 text-[15px]">
          A sample. Yours shows your own level, area scores and skills.
        </p>
        <div className="mx-auto mt-5 max-w-md pb-4">
          <PassportCard passport={SAMPLE_PASSPORT} sample />
        </div>
      </section>

      <Actions>
        <Link href="/" className={primary}>
          <Home size={18} aria-hidden />
          Go to home
        </Link>
      </Actions>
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
    <ApplyShell aside={<FlowAside kind="result" params={params} searchParams={searchParams} />}>
      <Result params={params} searchParams={searchParams} />
    </ApplyShell>
  );
}
