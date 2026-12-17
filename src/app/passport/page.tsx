import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "@/components/ui/Link";
import { ArrowRight, BadgeCheck, CalendarCheck, Hourglass, RotateCcw } from "lucide-react";
import AccountShell from "@/components/account/AccountShell";
import EmptyState from "@/components/account/EmptyState";
import PassportPanel from "@/components/passport/PassportPanel";
import PassportActions from "@/components/passport/PassportActions";
import { passportSharePath } from "@/lib/passport/share-link";
import { PassportSummaryBody } from "@/components/passport/PassportSummary";
import { AddSkillRow, LevelsGuide } from "@/components/passport/PassportDetails";
import { buildSamplePassport, GUEST_PASSPORT_HREF } from "@/lib/passport/sample";
import { getSessionUser } from "@/lib/auth/session";
import { getQualifyState } from "@/lib/services/qualify";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import { formatCmsTemplate, isCentreOnlyLevel, sortedLevels } from "@/lib/cms/helpers";
import {
  formatIstDate,
  formatIstDay,
  formatIstTime,
  roundFormatFor,
  toLevel,
} from "@/lib/qualify/rules";
import { passMarkPhrase, type LevelValue } from "@/lib/constants";

export const metadata: Metadata = { title: "Passport | Job Space" };

const ADD_SKILL_HREF = "/profile/career?next=/passport";

async function Passport() {
  const user = await getSessionUser();
  // Signed out: the passport section of the home page, not a sample passport here.
  // /recruiters carries the same section on every screen size; home hides it on phones.
  if (!user) redirect(GUEST_PASSPORT_HREF);

  const first = user.name?.split(" ")[0] ?? "";
  const [cms, state] = await Promise.all([getPublishedCmsConfig(), getQualifyState(user.id)]);
  const { passport } = state;
  const copy = cms.content.passport;
  const levels = sortedLevels(cms.levels);
  const topLevel = levels[levels.length - 1]?.level ?? 3;
  const formatMap = roundFormatFor(cms.rules, levels);

  if (passport) {
    const pendingBooking = state.upcoming ?? state.awaitingResult;
    const nextLevel = (passport.level + 1) as LevelValue;
    const nextCentreOnly = isCentreOnlyLevel(nextLevel, levels);
    return (
      <>
        {/* Phones: the whole passport first, on one screen; the rest follows below.
            Desktop: the details on the left, the passport on the right. */}
        <div className="flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_392px] lg:items-start lg:gap-x-12">
          <div className="contents">
            <div className="order-2 md:order-1 lg:col-start-1 lg:row-start-1">
              <p className="text-accent mt-6 text-sm font-bold tracking-[0.16em] uppercase md:mt-5">
                Level {passport.level} {passport.score}%
              </p>
              <h1 className="text-fg mt-1 text-[30px] leading-tight font-bold tracking-tight">
                You&apos;re qualified{first ? `, ${first}` : ""}
              </h1>
              <p className="text-subtle mt-1 text-[15px]">
                Valid to {passport.validTo}. Employers see your level, area scores and skills.
              </p>
            </div>
            <div className="order-3 lg:col-start-1 lg:row-start-2">
              <div className="border-line bg-surface mt-6 hidden flex-col gap-3.5 rounded-2xl border px-[18px] py-4 lg:flex">
                <PassportSummaryBody
                  passport={passport}
                  level={levels.find((l) => l.level === passport.level)}
                />
              </div>
              <PassportActions
                name={passport.name}
                sharePath={passportSharePath(passport.hunterId)}
              />

              <Link
                href="/jobs"
                className="bg-fg text-canvas mt-4 flex h-13 items-center justify-center gap-2 rounded-2xl text-[16px] font-semibold"
              >
                See more jobs
                <ArrowRight size={18} aria-hidden />
              </Link>
              <AddSkillRow href={ADD_SKILL_HREF} label={copy.addSkillRowLabel} />

              {passport.level < topLevel && !pendingBooking && (
                <section className="border-line bg-surface mt-4 rounded-2xl border p-4">
                  <p className="text-fg text-[16px] font-semibold">Move up to Level {nextLevel}</p>
                  <p className="text-subtle mt-1 text-[15px] leading-relaxed">
                    Pass a Level {nextLevel} round
                    {nextCentreOnly
                      ? ` at a PW centre (${formatMap.CENTRE.minutes} min)`
                      : ""} with {passMarkPhrase(nextLevel, levels)}. This passport moves up in
                    place, with a fresh {cms.rules.passportValidMonths} months and{" "}
                    {cms.rules.applicationsPerPassport} new applications from that day.{" "}
                    {state.nextBookableAt
                      ? `You can book your next round from ${formatIstDate(state.nextBookableAt)}.`
                      : "You can book it now."}
                  </p>
                  {!state.nextBookableAt && (
                    <Link
                      href="/qualify/book"
                      className="text-accent mt-2 inline-block text-[15px] font-semibold"
                    >
                      Book a Level {nextLevel} round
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
              <LevelsGuide
                current={passport.level}
                levels={levels}
                heading={copy.levelsGuideHeading}
              />
            </div>
          </div>
          <div className="order-1 mt-3 md:order-2 md:mt-6 lg:sticky lg:top-10 lg:col-start-2 lg:row-start-2">
            <PassportPanel passport={passport} levels={levels} fitScreen />
          </div>
        </div>
      </>
    );
  }

  const heading = <h1 className="text-fg mt-4 text-[32px] font-bold tracking-tight">Passport</h1>;
  const samplePassport = buildSamplePassport(cms.rules);

  if (state.awaitingResult) {
    const b = state.awaitingResult;
    const centre = b.centre;
    return (
      <PhoneFirst card={<PassportPreview sample={samplePassport} levels={levels} />}>
        {heading}
        <EmptyState
          icon={Hourglass}
          title={copy.awaitingResultTitle}
          body={`You took the ${formatMap[b.mode].title.toLowerCase()} round on ${formatIstDay(b.slotAt)}${centre ? ` at ${centre.name}` : ""}. Results usually come in 3 to 5 working days. Your passport appears here the moment they're in.`}
          action={{ href: `/qualify/${b.passCode}/result`, label: "Result" }}
        >
          <p className="text-subtle mt-4 text-sm">Booking pass {b.passCode}</p>
        </EmptyState>
        <LevelsGuide levels={levels} heading={copy.levelsGuideHeading} />
      </PhoneFirst>
    );
  }

  if (state.upcoming) {
    const b = state.upcoming;
    return (
      <PhoneFirst card={<PassportPreview sample={samplePassport} levels={levels} />}>
        {heading}
        <EmptyState
          icon={CalendarCheck}
          title={copy.upcomingBookingTitle}
          body={`${formatIstDay(b.slotAt)}, ${formatIstTime(b.slotAt)} IST ${formatMap[b.mode].title}. Your passport appears here once results are declared.`}
          action={{ href: `/qualify/${b.passCode}`, label: "View booking pass" }}
        />
        <LevelsGuide levels={levels} heading={copy.levelsGuideHeading} />
      </PhoneFirst>
    );
  }

  const last = state.lastResult;
  if (last && last.level === null) {
    const target = toLevel(last.targetLevel, levels) ?? 1;
    return (
      <PhoneFirst card={<PassportPreview sample={samplePassport} levels={levels} phoneOnly />}>
        {heading}
        <EmptyState
          icon={RotateCcw}
          title="Not this time"
          body={`You scored ${last.scorePercent ?? 0}% on ${formatIstDay(last.slotAt)}. You needed ${passMarkPhrase(target, levels)} for Level ${target}. ${
            state.nextBookableAt
              ? `You can reattempt from ${formatIstDate(state.nextBookableAt)}.`
              : "You can book your next round now."
          }`}
          action={
            state.nextBookableAt ? undefined : { href: "/qualify/book", label: "Book a round" }
          }
        />
        <LevelsGuide levels={levels} heading={copy.levelsGuideHeading} />
      </PhoneFirst>
    );
  }

  return (
    <PhoneFirst card={<PassportPreview sample={samplePassport} levels={levels} phoneOnly />}>
      {heading}
      <p className="text-subtle mt-1 text-[15px]">
        {first ? `${first}, prove` : "Prove"} it once and apply with proof. Pass a round at the
        level your job needs.
      </p>
      <EmptyState
        icon={BadgeCheck}
        title={state.nextBookableAt ? "You missed your last round" : copy.unissuedEmptyTitle}
        body={
          state.nextBookableAt
            ? `You can book a new round from ${formatIstDate(state.nextBookableAt)}.`
            : formatCmsTemplate(copy.unissuedEmptyBody, cms)
        }
      >
        {!state.nextBookableAt && (
          <Link
            href="/qualify/book"
            className="bg-fg text-canvas mt-5 block rounded-xl py-3 text-[15px] font-semibold"
          >
            {copy.unissuedCtaLabel}
          </Link>
        )}
        <Link
          href="/passport/sample"
          className="border-line text-fg hover:bg-canvas mt-3 block rounded-xl border py-3 text-[15px] font-semibold"
        >
          See what a passport looks like
        </Link>
      </EmptyState>
      <LevelsGuide levels={levels} heading={copy.levelsGuideHeading} />
    </PhoneFirst>
  );
}

/** Phones: the passport card first, on one screen; everything else follows below it. */
function PhoneFirst({ card, children }: { card: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_392px] lg:items-start lg:gap-x-12">
      <div className="order-2 md:order-1 lg:col-start-1 lg:row-start-1">{children}</div>
      <div className="order-1 md:order-2 lg:sticky lg:top-10 lg:col-start-2 lg:row-start-1">
        {card}
      </div>
    </div>
  );
}

function PassportPreview({
  sample,
  levels,
  phoneOnly = false,
}: {
  sample: ReturnType<typeof buildSamplePassport>;
  levels: ReturnType<typeof sortedLevels>;
  /** Hidden on tablets, where the page links to the sample instead. */
  phoneOnly?: boolean;
}) {
  return (
    <section
      className={`mt-3 md:mt-8 lg:mt-5 ${phoneOnly ? "md:hidden lg:block" : ""}`}
      aria-labelledby="preview-heading"
    >
      <h2 id="preview-heading" className="text-fg text-[17px] font-bold md:text-[18px]">
        How your passport will look
      </h2>
      <p className="text-subtle mt-1 hidden text-[15px] md:block">
        A sample. Yours shows your own scores.
      </p>
      <div className="mt-2.5 pb-3 md:mt-5">
        <PassportPanel passport={sample} sample levels={levels} fitScreen />
      </div>
    </section>
  );
}

export default function PassportPage() {
  return (
    <AccountShell narrow="until-desktop" desktopBack={false}>
      <Passport />
    </AccountShell>
  );
}
