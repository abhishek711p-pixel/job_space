import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { redirect } from "next/navigation";
import { CalendarClock } from "lucide-react";
import ApplyShell from "@/components/apply/ApplyShell";
import FlowAside from "@/components/apply/FlowAside";
import ApplyJobCard from "@/components/apply/ApplyJobCard";
import BookingForm, { type DayOption, type SlotOption } from "@/components/qualify/BookingForm";
import ApplySteps from "@/components/apply/ApplySteps";
import { requireUser } from "@/lib/auth/session";
import { jobBackHref, signInHref } from "@/lib/auth/next-path";
import { getApplyJob } from "@/lib/services/apply-job";
import { isLearnerProfileComplete } from "@/lib/services/profile";
import { centreSeatsTaken, getQualifyState, seatsTaken } from "@/lib/services/qualify";
import { centresForBooking } from "@/lib/services/centres";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import {
  bookableDays,
  formatIstDate,
  formatIstTime,
  istDayKey,
  istInstant,
  quickSlotAt,
  reattemptWait,
  slotsForDay,
  toLevel,
  type RoundModeValue,
} from "@/lib/qualify/rules";
import { quickTestSlotMinutes } from "@/lib/env";

export const metadata: Metadata = {
  title: "Book your Qualification round | Job Space",
  robots: { index: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function toOptions(
  mode: RoundModeValue,
  days: string[],
  now: Date,
  taken: Record<string, number>,
  rules: Awaited<ReturnType<typeof getPublishedCmsConfig>>["rules"],
) {
  return Object.fromEntries(
    days.map((day) => [
      day,
      slotsForDay(mode, day, now, taken, rules).map((s): SlotOption => ({
        at: s.at.toISOString(),
        label: formatIstTime(s.at),
        open: s.open,
        reason: s.reason,
      })),
    ]),
  );
}

function withQuickSlot(slots: Record<string, SlotOption[]>, at: Date | null) {
  if (!at) return slots;
  const day = istDayKey(at);
  const quick: SlotOption = {
    at: at.toISOString(),
    label: `${formatIstTime(at)} (test)`,
    open: true,
    reason: "",
  };
  return { ...slots, [day]: [quick, ...(slots[day] ?? []).filter((s) => s.at !== quick.at)] };
}

async function Book({ searchParams }: { searchParams: SearchParams }) {
  const rawJob = (await searchParams).job;
  const jobParam = typeof rawJob === "string" ? rawJob : null;
  const here = `/qualify/book${jobParam ? `?job=${jobParam}` : ""}`;
  const user = await requireUser(here);
  if (!user.name) redirect(signInHref(here));

  const now = new Date();
  const [cms, job, profileDone, state] = await Promise.all([
    getPublishedCmsConfig(),
    jobParam ? getApplyJob(jobParam) : null,
    isLearnerProfileComplete(user.id),
    getQualifyState(user.id, now),
  ]);

  if (!profileDone) {
    redirect(job ? `/jobs/${job.id}/apply` : `/profile/career?next=${encodeURIComponent(here)}`);
  }

  const booking = state.upcoming ?? state.awaitingResult;
  if (booking) redirect(`/qualify/${booking.passCode}${job ? `?job=${job.id}` : ""}`);

  const header = (
    <>
      <div className="pt-4">
        <ApplySteps current={3} jobId={job?.id} />
      </div>
      {job && <ApplyJobCard job={job} />}
    </>
  );

  const quickAt =
    quickTestSlotMinutes !== undefined ? quickSlotAt(now, quickTestSlotMinutes) : null;

  // A passport with every application used covers nothing: its holder books a new round.
  const usedUp = Boolean(state.passport && state.passport.applicationsLeft <= 0);
  const held = state.passport && !usedUp ? state.passport.level : 0;
  const maxLevel = cms.levels[cms.levels.length - 1]?.level ?? 3;
  const jobLevel = job ? toLevel(job.level, cms.levels) : null;
  if (!quickAt && job && jobLevel !== null && held >= jobLevel) {
    return (
      <>
        {header}
        <section className="border-line bg-surface mt-6 rounded-2xl border p-6 text-center">
          <span className="bg-accent-soft text-accent mx-auto grid h-12 w-12 place-items-center rounded-xl">
            <CalendarClock size={22} aria-hidden />
          </span>
          <h1 className="text-fg mt-3 text-[22px] font-bold">
            Your Level {held} passport covers this job
          </h1>
          <p className="text-subtle mx-auto mt-2 max-w-sm text-[15px] leading-relaxed">
            No round needed. Apply with your passport now.
          </p>
          <Link
            href={`/jobs/${job.id}/apply?step=apply`}
            className="bg-fg text-canvas mt-5 block rounded-xl py-3 text-[15px] font-semibold"
          >
            Apply now
          </Link>
        </section>
      </>
    );
  }
  if (!quickAt && ((jobLevel === null && held >= maxLevel) || state.nextBookableAt)) {
    return (
      <>
        {header}
        <section className="border-line bg-surface mt-6 rounded-2xl border p-6 text-center">
          <span className="bg-accent-soft text-accent mx-auto grid h-12 w-12 place-items-center rounded-xl">
            <CalendarClock size={22} aria-hidden />
          </span>
          <h1 className="text-fg mt-3 text-[22px] font-bold">
            {held >= maxLevel
              ? `You're already at Level ${maxLevel}`
              : `Your next round opens on ${formatIstDate(state.nextBookableAt ?? now)}`}
          </h1>
          <p className="text-subtle mx-auto mt-2 max-w-sm text-[15px] leading-relaxed">
            {held >= maxLevel
              ? `Your passport is valid to ${state.passport?.validTo}. There's no higher level to take.`
              : `Rounds open again ${reattemptWait(cms.rules.reattemptDays)}.`}
          </p>
          <Link
            href="/passport"
            className="bg-fg text-canvas mt-5 block rounded-xl py-3 text-[15px] font-semibold"
          >
            Go to passport
          </Link>
        </section>
      </>
    );
  }

  const centres = await centresForBooking(job?.id ?? null);
  const dayKeys = bookableDays(now, cms.rules.bookingWindowDays);
  if (quickAt && !dayKeys.includes(istDayKey(quickAt))) dayKeys.unshift(istDayKey(quickAt));
  const [onlineTaken, centreTaken] = await Promise.all([
    seatsTaken("ONLINE", null, now),
    centreSeatsTaken(
      centres.map((c) => c.id),
      now,
    ),
  ]);

  if (job && job.roundMode === "CENTRE" && centres.length === 0) {
    return (
      <>
        {header}
        <section className="border-line bg-surface mt-6 rounded-2xl border p-6 text-center">
          <span className="bg-accent-soft text-accent mx-auto grid h-12 w-12 place-items-center rounded-xl">
            <CalendarClock size={22} aria-hidden />
          </span>
          <h1 className="text-fg mt-3 text-[22px] font-bold">No centre is open for this job yet</h1>
          <p className="text-subtle mx-auto mt-2 max-w-sm text-[15px] leading-relaxed">
            This job&apos;s round runs at a PW centre, and none is open yet. Check back in a few
            days.
          </p>
          <Link
            href={`/jobs/${job.id}`}
            className="bg-fg text-canvas mt-5 block rounded-xl py-3 text-[15px] font-semibold"
          >
            Back to the job
          </Link>
        </section>
      </>
    );
  }

  const days: DayOption[] = dayKeys.map((key) => {
    const noon = istInstant(key, "12:00");
    return {
      key,
      weekday: noon.toLocaleDateString("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" }),
      day: noon.toLocaleDateString("en-IN", { day: "numeric", timeZone: "Asia/Kolkata" }),
      month: noon.toLocaleDateString("en-IN", { month: "short", timeZone: "Asia/Kolkata" }),
    };
  });

  return (
    <>
      {header}
      <BookingForm
        jobId={job?.id ?? null}
        days={days}
        onlineSlots={withQuickSlot(
          toOptions("ONLINE", dayKeys, now, onlineTaken ?? {}, cms.rules),
          quickAt,
        )}
        centreSlots={Object.fromEntries(
          centres.map((c) => [
            c.id,
            toOptions("CENTRE", dayKeys, now, centreTaken[c.id] ?? {}, cms.rules),
          ]),
        )}
        centres={centres}
        userCity={user.city}
        hasPassportLevel={held > 0 ? held : null}
        lastScore={state.lastResult?.scorePercent ?? null}
        jobLevel={jobLevel}
        jobRoundMode={job?.roundMode ?? null}
        levels={cms.levels}
        rules={cms.rules}
        copy={cms.content.passport}
      />
    </>
  );
}

export default function BookPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ApplyShell
      aside={<FlowAside kind="book" searchParams={searchParams} />}
      backTo={searchParams.then(jobBackHref)}
    >
      <Book searchParams={searchParams} />
    </ApplyShell>
  );
}
