import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CalendarPlus, Hourglass, LifeBuoy, Mail } from "lucide-react";
import ApplyShell from "@/components/apply/ApplyShell";
import ApplyJobCard from "@/components/apply/ApplyJobCard";
import ApplySteps from "@/components/auth/ApplySteps";
import BookingTicket from "@/components/qualify/BookingTicket";
import { CancelBookingButton, EmailLinkButton } from "@/components/qualify/TicketActions";
import MockRoundCard from "@/components/qualify/MockRoundCard";
import PrepCourseCard from "@/components/qualify/PrepCourseCard";
import { requireUser } from "@/lib/auth/session";
import { signInHref } from "@/lib/auth/next-path";
import { getApplyJob } from "@/lib/services/apply-job";
import { getBookingByCode } from "@/lib/services/qualify";
import { findCentre } from "@/lib/qualify/centres";
import {
  formatIstDay,
  formatIstTime,
  LINK_OPENS_EARLY_MINUTES,
  roundPhase,
} from "@/lib/qualify/rules";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: "Your booking | Job Space", robots: { index: false } };

type Params = Promise<{ code: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function Booked({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { code } = await params;
  const rawJob = (await searchParams).job;
  const here = `/qualify/${code}`;
  const user = await requireUser(here);
  if (!user.name) redirect(signInHref(here));

  const booking = await getBookingByCode(user.id, code);
  if (!booking) notFound();

  const jobId = typeof rawJob === "string" ? rawJob : booking.jobId;
  const job = jobId ? await getApplyJob(jobId) : null;
  const first = user.name.split(" ")[0];
  const centre = findCentre(booking.centreId);
  const phase = roundPhase(booking.slotAt, booking.durationMin, new Date());
  const opensAt = new Date(booking.slotAt.getTime() - LINK_OPENS_EARLY_MINUTES * 60_000);

  const header = job && (
    <>
      <div className="pt-4">
        <ApplySteps current={3} />
      </div>
      <ApplyJobCard job={job} />
    </>
  );

  if (booking.status === "RESULT_DECLARED" || booking.status === "ABSENT") {
    redirect("/passport");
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

  if (phase === "ended") {
    return (
      <>
        {header}
        <span className="bg-accent-soft text-accent mt-7 grid h-12 w-12 place-items-center rounded-2xl">
          <Hourglass size={22} aria-hidden />
        </span>
        <h1 className="text-fg mt-4 text-[28px] leading-tight font-bold tracking-tight">
          Your results are yet to be declared
        </h1>
        <p className="text-subtle mt-2 text-[16px] leading-relaxed">
          You took the round on {formatIstDay(booking.slotAt)}. Results usually come in 3 to 5
          working days. We&apos;ll email {user.email ?? "you"} and your passport appears on the
          Passport tab.
        </p>
        <BookingTicket booking={booking} centre={centre} stamp="TAKEN" />
        <Link
          href="/passport"
          className="bg-fg text-canvas mt-6 block rounded-2xl py-3.5 text-center text-[16px] font-semibold"
        >
          Go to passport
        </Link>
      </>
    );
  }

  return (
    <>
      {header}
      <h1 className="text-fg mt-7 text-[28px] leading-tight font-bold tracking-tight">
        You&apos;re booked, {first}
      </h1>
      <p className="text-subtle mt-2 text-[16px] leading-relaxed">
        {user.email
          ? `We've sent the details to ${user.email}.`
          : "Keep this pass handy on the day."}{" "}
        {booking.mode === "ONLINE"
          ? `Your test link opens ${LINK_OPENS_EARLY_MINUTES} minutes before the slot.`
          : "Show this pass at the centre's front desk."}
      </p>

      <BookingTicket booking={booking} centre={centre} stamp="BOOKED" />

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Link
          href="/"
          className="border-line text-fg hover:bg-canvas flex h-12 items-center justify-center rounded-2xl border text-[15px] font-semibold"
        >
          Go to home
        </Link>
        <a
          href={`/qualify/${booking.passCode}/calendar`}
          className="bg-fg text-canvas flex h-12 items-center justify-center gap-2 rounded-2xl text-[15px] font-semibold"
        >
          <CalendarPlus size={17} aria-hidden />
          Add to calendar
        </a>
      </div>

      {booking.mode === "ONLINE" && (
        <section className="border-line bg-surface mt-6 rounded-2xl border p-4">
          <p className="text-fg text-[16px] font-semibold">Your test link</p>
          <p className="text-subtle mt-1 text-[15px] leading-relaxed">
            Open it on a laptop or desktop. It works from {formatIstTime(opensAt)} on{" "}
            {formatIstDay(booking.slotAt)}.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href={`/qualify/${booking.passCode}/start`}
              className="bg-canvas text-fg hover:bg-line rounded-xl px-4 py-2.5 text-[15px] font-semibold"
            >
              {phase === "open" ? "Start the round" : "Open test page"}
            </Link>
            {user.email && <EmailLinkButton passCode={booking.passCode} />}
          </div>
        </section>
      )}

      <MockRoundCard available={Boolean(env.LINEUPX_MOCK_URL)} hasEmail={Boolean(user.email)} />

      <section className="bg-canvas mt-4 rounded-2xl p-4">
        <p className="text-fg flex items-center gap-2 text-[16px] font-semibold">
          <LifeBuoy size={17} aria-hidden />
          Need help?
        </p>
        <p className="text-subtle mt-1 text-[15px] leading-relaxed">
          Can&apos;t make it, or something looks wrong? Write to us with your booking pass ID.
        </p>
        <a
          href={`mailto:support@pwskills.com?subject=${encodeURIComponent(`Qualification round ${booking.passCode}`)}`}
          className="text-accent mt-2 inline-flex items-center gap-1.5 text-[15px] font-semibold"
        >
          <Mail size={15} aria-hidden />
          support@pwskills.com
        </a>
      </section>

      <PrepCourseCard />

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
    <ApplyShell>
      <Booked params={params} searchParams={searchParams} />
    </ApplyShell>
  );
}
