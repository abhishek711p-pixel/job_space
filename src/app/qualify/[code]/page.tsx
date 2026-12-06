import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight, CalendarPlus, LifeBuoy, Mail } from "lucide-react";
import ApplyShell from "@/components/apply/ApplyShell";
import FlowAside from "@/components/apply/FlowAside";
import ApplyJobCard from "@/components/apply/ApplyJobCard";
import ApplySteps from "@/components/apply/ApplySteps";
import BookingTicket from "@/components/qualify/BookingTicket";
import {
  AddToCalendarButton,
  CancelBookingButton,
  EmailLinkButton,
} from "@/components/qualify/TicketActions";
import BringWithYou from "@/components/qualify/BringWithYou";
import { requireUser } from "@/lib/auth/session";
import { jobBackHref, signInHref } from "@/lib/auth/next-path";
import { getApplyJob } from "@/lib/services/apply-job";
import { getBookingByCode } from "@/lib/services/qualify";
import { lineupxRound } from "@/lib/services/lineupx-rounds";
import { prisma } from "@/lib/db";
import EmailVerify from "@/components/coding/EmailVerify";
import { formatIstDay, formatIstTime, roundPhase } from "@/lib/qualify/rules";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import { emailEnabled } from "@/lib/email";

export const metadata: Metadata = { title: "Your booking | Job Space", robots: { index: false } };

type Params = Promise<{ code: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function Booked({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { code } = await params;
  const rawJob = (await searchParams).job;
  const here = `/qualify/${code}`;
  const user = await requireUser(here);
  if (!user.name) redirect(signInHref(here));

  const [booking, cms] = await Promise.all([
    getBookingByCode(user.id, code),
    getPublishedCmsConfig(),
  ]);
  if (!booking) notFound();

  const jobId = typeof rawJob === "string" ? rawJob : booking.jobId;
  const job = jobId ? await getApplyJob(jobId) : null;
  const first = user.name.split(" ")[0];
  const centre = booking.centre;
  const earlyMin = cms.rules.linkOpensEarlyMinutes;
  const phase = roundPhase(booking.slotAt, booking.durationMin, new Date(), earlyMin);
  const opensAt = new Date(booking.slotAt.getTime() - earlyMin * 60_000);
  const onLineupx = booking.status === "BOOKED" && lineupxRound(booking.mode) !== null;
  const account = onLineupx
    ? await prisma.user.findUnique({
        where: { id: user.id },
        select: { email: true, emailVerifiedAt: true },
      })
    : null;
  const needsEmail = account !== null && !(account.email && account.emailVerifiedAt);
  const showLink = booking.mode === "ONLINE" || onLineupx;

  const header = (
    <>
      <div className="pt-4">
        <ApplySteps current={3} jobId={job?.id} />
      </div>
      {job && <ApplyJobCard job={job} />}
    </>
  );

  if (booking.status === "RESULT_DECLARED" || booking.status === "ABSENT") {
    redirect(`/qualify/${booking.passCode}/result${job ? `?job=${job.id}` : ""}`);
  }
  if (booking.status === "CANCELLED") {
    return (
      <>
        {header}
        <h1 className="text-fg mt-7 text-[28px] font-bold tracking-tight">Booking cancelled</h1>
        <p className="text-subtle mt-2 text-[16px]">
          This slot is free again. Book a new time whenever you&apos;re ready.
        </p>
        <Link
          href={`/qualify/book${job ? `?job=${job.id}` : ""}`}
          className="bg-fg text-canvas mt-6 block rounded-2xl py-3.5 text-center text-[16px] font-semibold"
        >
          Book a round
        </Link>
      </>
    );
  }

  const jobQuery = job ? `?job=${job.id}` : "";
  if (phase === "ended") redirect(`/qualify/${booking.passCode}/result${jobQuery}`);

  return (
    <>
      {header}
      <h1 className="text-fg mt-7 text-[28px] leading-tight font-bold tracking-tight">
        You&apos;re booked, {first}
      </h1>
      <p className="text-subtle mt-2 text-[16px] leading-relaxed">
        {user.email && emailEnabled
          ? `We've sent the details to ${user.email}.`
          : "Keep this pass handy on the day."}{" "}
        {booking.mode === "ONLINE"
          ? `Your test link opens ${earlyMin} minutes before the slot.`
          : "Show this pass at the centre's front desk."}
      </p>

      <BookingTicket
        booking={booking}
        centre={centre}
        stamp="BOOKED"
        rules={cms.rules}
        levels={cms.levels}
      />

      <div className="mt-4 grid grid-cols-2 items-start gap-3">
        <Link
          href="/"
          className="border-line text-fg hover:bg-canvas flex h-12 items-center justify-center rounded-2xl border text-[15px] font-semibold"
        >
          Go to home
        </Link>
        {/* Into the calendar of the email they signed up with; a link when email can't be sent. */}
        {user.email && emailEnabled ? (
          <AddToCalendarButton
            passCode={booking.passCode}
            className="bg-fg text-canvas flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-[15px] font-semibold"
          />
        ) : (
          <a
            href={`/qualify/${booking.passCode}/calendar`}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-fg text-canvas flex h-12 items-center justify-center gap-2 rounded-2xl text-[15px] font-semibold"
          >
            <CalendarPlus size={17} aria-hidden />
            Add to calendar
          </a>
        )}
      </div>

      {booking.mode === "CENTRE" && <BringWithYou className="mt-6" />}

      {showLink && (
        <section className="border-line bg-surface mt-6 rounded-2xl border p-4">
          <p className="text-fg text-[16px] font-semibold">Your test link</p>
          <p className="text-subtle mt-1 text-[15px] leading-relaxed">
            {booking.mode === "CENTRE"
              ? "At the centre, sign in on the computer you're given and open this page."
              : "Open it on a laptop or desktop."}{" "}
            It works from {formatIstTime(opensAt)} on {formatIstDay(booking.slotAt)}.
          </p>
          {needsEmail && (
            <div className="mt-4">
              <p className="text-fg text-[15px] font-semibold">Verify your email before the day</p>
              <p className="text-subtle mt-1 mb-3 text-[15px] leading-relaxed">
                Your round opens using the email registered with your PW IOI account.
              </p>
              <EmailVerify email={account?.email ?? null} verified={false} />
            </div>
          )}
          <div className="mt-3 flex flex-wrap items-start gap-2">
            <Link
              href={`/qualify/${booking.passCode}/start`}
              className="bg-canvas text-fg hover:bg-line rounded-xl px-4 py-2.5 text-[15px] font-semibold"
            >
              {phase === "open" ? "Start the round" : "Open test page"}
            </Link>
            {user.email && emailEnabled && <EmailLinkButton passCode={booking.passCode} />}
          </div>
        </section>
      )}

      <section className="bg-canvas mt-4 rounded-2xl p-4">
        <p className="text-fg flex items-center gap-2 text-[16px] font-semibold">
          <LifeBuoy size={17} aria-hidden />
          Need help?
        </p>
        <p className="text-subtle mt-1 text-[15px] leading-relaxed">
          Can&apos;t make it, or something looks wrong? Write to us with your booking pass ID.
        </p>
        <a
          href={`mailto:${cms.content.footer.supportEmail}?subject=${encodeURIComponent(`Qualification round ${booking.passCode}`)}`}
          className="text-accent mt-2 inline-flex items-center gap-1.5 text-[15px] font-semibold"
        >
          <Mail size={15} aria-hidden />
          {cms.content.footer.supportEmail}
        </a>
      </section>

      {phase === "upcoming" && (
        <div className="mt-6 text-center">
          <CancelBookingButton passCode={booking.passCode} />
        </div>
      )}
      {centre === null && booking.mode === "CENTRE" && (
        <p className="text-danger mt-4 text-sm">
          This centre is no longer listed. Contact support.
        </p>
      )}

      <div className="border-line bg-surface/95 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur lg:static lg:mt-8 lg:rounded-2xl lg:border lg:pb-0">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3 lg:max-w-none lg:px-5 lg:py-4">
          <p className="text-subtle min-w-0 flex-1 text-sm leading-snug">
            <span className="text-fg block font-semibold">Booking confirmed</span>
            Next: step 4, your result
          </p>
          <Link
            href={`/qualify/${booking.passCode}/result${jobQuery}`}
            className="bg-fg text-canvas flex h-12 shrink-0 items-center gap-2 rounded-2xl px-5 text-[16px] font-semibold"
          >
            Next stage
            <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
      </div>
    </>
  );
}

export default function BookedPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  return (
    <ApplyShell
      aside={<FlowAside kind="booked" params={params} searchParams={searchParams} />}
      backTo={searchParams.then(jobBackHref)}
    >
      <Booked params={params} searchParams={searchParams} />
    </ApplyShell>
  );
}
