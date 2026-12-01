import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "@/components/ui/Link";
import { ArrowRight, BadgeCheck, CalendarCheck, Hourglass, RotateCcw } from "lucide-react";
import AccountShell from "@/components/account/AccountShell";
import EmptyState from "@/components/account/EmptyState";
import PassportPanel from "@/components/passport/PassportPanel";
import PassportActions from "@/components/passport/PassportActions";
import { AddSkillRow, LevelsGuide } from "@/components/passport/PassportDetails";
import { GUEST_PASSPORT_HREF, SAMPLE_PASSPORT } from "@/lib/passport/sample";
import { getSessionUser } from "@/lib/auth/session";
import { getQualifyState } from "@/lib/services/qualify";
import {
  formatIstDate,
  formatIstDay,
  formatIstTime,
  ROUND_FORMAT,
  toLevel,
} from "@/lib/qualify/rules";
import { passMarkLabel, type LevelValue } from "@/lib/constants";

export const metadata: Metadata = { title: "Passport | Job Space" };

const ADD_SKILL_HREF = "/profile/career?next=/passport";

async function Passport() {
  const user = await getSessionUser();
  // Signed out: the passport section of the home page, not a sample passport here.
  // /recruiters carries the same section on every screen size; home hides it on phones.
  if (!user) redirect(GUEST_PASSPORT_HREF);

  const first = user.name?.split(" ")[0] ?? "";
  const state = await getQualifyState(user.id);
  const { passport } = state;

  if (passport) {
    const pendingBooking = state.upcoming ?? state.awaitingResult;
    return (
      <>
        <p className="text-accent mt-5 text-sm font-bold tracking-[0.16em] uppercase">
          Level {passport.level} · {passport.score}%
        </p>
        <h1 className="text-fg mt-1 text-[30px] leading-tight font-bold tracking-tight">
          You&apos;re a HUNTER{first ? `, ${first}` : ""}
        </h1>
        <p className="text-subtle mt-1 text-[15px]">
          Valid to {passport.validTo}. Employers see your level, area scores and skills.
        </p>
        <div className="mt-6">
          <PassportPanel passport={passport} />
        </div>
        <PassportActions name={passport.name} />

        <Link
          href="/jobs"
          className="bg-fg text-canvas mt-4 flex h-13 items-center justify-center gap-2 rounded-2xl text-[16px] font-semibold"
        >
          See more jobs
          <ArrowRight size={18} aria-hidden />
        </Link>
        <AddSkillRow href={ADD_SKILL_HREF} />

        {passport.level < 3 && !pendingBooking && (
          <section className="border-line bg-surface mt-4 rounded-2xl border p-4">
            <p className="text-fg text-[16px] font-semibold">
              Move up to Level {passport.level + 1}
            </p>
            <p className="text-subtle mt-1 text-[15px] leading-relaxed">
              Pass a Level {passport.level + 1} round
              {passport.level + 1 === 3
                ? ` at a PW centre (${ROUND_FORMAT.CENTRE.minutes} min)`
                : ""}{" "}
              with {passMarkLabel((passport.level + 1) as LevelValue)}
              {passport.level + 1 === 3 ? "" : " or more"}. This passport moves up in place, with a
              fresh 3 months and 3 new applications from that day.{" "}
              {state.nextBookableAt
                ? `You can book your next round from ${formatIstDate(state.nextBookableAt)}.`
                : "You can book it now."}
            </p>
            {!state.nextBookableAt && (
              <Link
                href="/qualify/book"
                className="text-accent mt-2 inline-block text-[15px] font-semibold"
              >
                Book a Level {passport.level + 1} round
              </Link>
            )}
          </section>
        )}
        {pendingBooking && (
          <Link
            href={`/qualify/${pendingBooking.passCode}`}
            className="border-line bg-surface hover:bg-canvas mt-4 flex items-center gap-3 rounded-2xl border p-4"
          >
            <CalendarCheck size={20} className="text-accent shrink-0" aria-hidden />
            <span className="text-fg flex-1 text-[15px]">
              Next round: {formatIstDay(pendingBooking.slotAt)},{" "}
              {formatIstTime(pendingBooking.slotAt)}
            </span>
            <ArrowRight size={16} className="text-subtle" aria-hidden />
          </Link>
        )}
        <LevelsGuide current={passport.level} />
      </>
    );
  }

  const heading = <h1 className="text-fg mt-4 text-[32px] font-bold tracking-tight">Passport</h1>;

  if (state.awaitingResult) {
    const b = state.awaitingResult;
    const centre = b.centre;
    return (
      <>
        {heading}
        <EmptyState
          icon={Hourglass}
          title="Your test results are yet to be announced"
          body={`You took the ${ROUND_FORMAT[b.mode].title.toLowerCase()} round on ${formatIstDay(b.slotAt)}${centre ? ` at ${centre.name}` : ""}. Results usually come in 3 to 5 working days. Your passport appears here the moment they're in.`}
        >
          <p className="text-subtle mt-4 text-sm">Booking pass {b.passCode}</p>
        </EmptyState>
        <PassportPreview />
        <LevelsGuide />
      </>
    );
  }

  if (state.upcoming) {
    const b = state.upcoming;
    return (
      <>
        {heading}
        <EmptyState
          icon={CalendarCheck}
          title="Your Qualification round is booked"
          body={`${formatIstDay(b.slotAt)}, ${formatIstTime(b.slotAt)} IST · ${ROUND_FORMAT[b.mode].title}. Your passport appears here once results are declared.`}
          action={{ href: `/qualify/${b.passCode}`, label: "View booking pass" }}
        />
        <PassportPreview />
        <LevelsGuide />
      </>
    );
  }

  const last = state.lastResult;
  if (last && last.level === null) {
    return (
      <>
        {heading}
        <EmptyState
          icon={RotateCcw}
          title="Not this time"
          body={`You scored ${last.scorePercent ?? 0}% on ${formatIstDay(last.slotAt)}. You needed ${passMarkLabel(toLevel(last.targetLevel) ?? 1)} for Level ${toLevel(last.targetLevel) ?? 1}. ${
            state.nextBookableAt
              ? `You can reattempt from ${formatIstDate(state.nextBookableAt)}.`
              : "You can book your next round now."
          }`}
          action={
            state.nextBookableAt ? undefined : { href: "/qualify/book", label: "Book a round" }
          }
        />
        <LevelsGuide />
      </>
    );
  }

  return (
    <>
      {heading}
      <p className="text-subtle mt-1 text-[15px]">
        {first ? `${first}, prove` : "Prove"} it once and apply with proof. Pass a round at the
        level your job needs.
      </p>
      <EmptyState
        icon={BadgeCheck}
        title={
          state.nextBookableAt
            ? "You missed your last round"
            : "Take your first Qualification round"
        }
        body={
          state.nextBookableAt
            ? `You can book a new round from ${formatIstDate(state.nextBookableAt)}.`
            : "One proctored round, online or at a PW centre. Clear it and your passport appears here with your level, scores and skills. It stays valid for 3 months."
        }
      >
        {!state.nextBookableAt && (
          <Link
            href="/qualify/book"
            className="bg-fg text-canvas mt-5 block rounded-xl py-3 text-[15px] font-semibold"
          >
            Book your round
          </Link>
        )}
        <Link
          href="/passport/sample"
          className="border-line text-fg hover:bg-canvas mt-3 block rounded-xl border py-3 text-[15px] font-semibold"
        >
          See what a passport looks like
        </Link>
      </EmptyState>
      <LevelsGuide />
    </>
  );
}

function PassportPreview() {
  return (
    <section className="mt-8" aria-labelledby="preview-heading">
      <h2 id="preview-heading" className="text-fg text-[18px] font-bold">
        How your passport will look
      </h2>
      <p className="text-subtle mt-1 text-[15px]">A sample. Yours shows your own scores.</p>
      <div className="mt-5 pb-3">
        <PassportPanel passport={SAMPLE_PASSPORT} sample />
      </div>
    </section>
  );
}

export default function PassportPage() {
  return (
    <AccountShell narrow>
      <Passport />
    </AccountShell>
  );
}
