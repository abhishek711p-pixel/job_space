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
import PassportPanel from "@/components/passport/PassportPanel";
import AreaScores from "@/components/qualify/AreaScores";
import ResultWatcher from "@/components/qualify/ResultWatcher";
import { requireUser } from "@/lib/auth/session";
import { jobBackHref, signInHref } from "@/lib/auth/next-path";
import { passMarkLabel } from "@/lib/constants";
import { buildSamplePassport } from "@/lib/passport/sample";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import { clampCmsLevel, findLevelConfig } from "@/lib/cms/helpers";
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
  toLevel,
} from "@/lib/qualify/rules";

export const metadata: Metadata = { title: "Your result | Job Space", robots: { index: false } };

type Params = Promise<{ code: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const primary =
  "bg-fg text-canvas flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-[16px] font-semibold whitespace-nowrap";
const secondary =
  "border-line bg-surface text-fg flex h-12 flex-1 items-center justify-center rounded-2xl border px-4 text-[16px] font-semibold whitespace-nowrap min-[400px]:flex-none";

function Actions({ children }: { children: React.ReactNode }) {
  return (
    <div className="border-line bg-surface/95 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur lg:static lg:mt-8 lg:rounded-2xl lg:border lg:pb-0">
      <div className="mx-auto grid max-w-2xl gap-2 px-4 py-3 min-[400px]:flex min-[400px]:gap-3 lg:max-w-none lg:px-5 lg:py-4">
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
  const samplePassport = buildSamplePassport(cms.rules);

  const header = (
    <>
      <div className="pt-4">
        <ApplySteps current={4} jobId={job?.id} />
      </div>
      {job && <ApplyJobCard job={job} />}
    </>
  );

  if (kind === "cleared" && passport) {
    const level = clampCmsLevel(booking.level ?? 1, cms.levels);
    const levelDef = findLevelConfig(cms.levels, level);
    const applied = job ? await getApplicationForJob(user.id, job.id) : null;
    const next = (
      <>
        {job && applied ? (
          <Link href="/applications" className={primary}>
            View application
          </Link>
        ) : job ? (
          <Link href={`/jobs/${job.id}/apply?step=apply`} className={primary}>
            Continue to apply
            <ArrowRight size={18} aria-hidden />
          </Link>
        ) : (
          <Link href="/jobs" className={primary}>
            Find jobs for your level
          </Link>
        )}
        <Link href="/passport" className={secondary}>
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
            Level {level} · {levelDef.name}
          </span>
          . Your PW Job Passport is ready, valid till {passport.validTo}, with{" "}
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
            Your PW Job Passport
          </h2>
          <p className="text-subtle mt-1 text-[15px]">
            Employers see this when you apply. Passport ID {passport.hunterId}.
          </p>
          <div className="mx-auto mt-5 max-w-md pb-4">
            <PassportPanel passport={passport} levels={cms.levels} />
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
          the round on {roundDay}. A Level {target} round needs {passMarkLabel(target, cms.levels)}.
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

        <Actions>
          <BookAgain at={nextBookableAt} jobId={job?.id ?? null} />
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
          <Link href="/jobs" className={secondary}>
            Browse jobs
          </Link>
        </Actions>
      </>
    );
  }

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
          <span className="text-subtle block text-sm">
            {booking.mode === "CENTRE" ? cms.rules.centreRound.title : cms.rules.onlineRound.title}
          </span>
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
          <PassportPanel passport={samplePassport} sample levels={cms.levels} />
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
    <ApplyShell
      aside={<FlowAside kind="result" params={params} searchParams={searchParams} />}
      backTo={searchParams.then(jobBackHref)}
    >
      <Result params={params} searchParams={searchParams} />
    </ApplyShell>
  );
}
