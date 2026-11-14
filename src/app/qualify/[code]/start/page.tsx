import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { ArrowUpRight, Clock3, Laptop, MonitorCheck } from "lucide-react";
import ApplyShell from "@/components/apply/ApplyShell";
import { CopyLinkButton, EmailLinkButton } from "@/components/qualify/TicketActions";
import { requireUser } from "@/lib/auth/session";
import { signInHref } from "@/lib/auth/next-path";
import { appOrigin } from "@/lib/app-url";
import { env } from "@/lib/env";
import { getBookingByCode } from "@/lib/services/qualify";
import { formatIstDay, formatIstTime, roundPhase, roundWindow } from "@/lib/qualify/rules";

export const metadata: Metadata = {
  title: "Qualification round | Job Space",
  robots: { index: false },
};

type Params = Promise<{ code: string }>;

const PHONE_UA = /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i;

/**
 * The link we email. It only leads to the round on a laptop or desktop, and only
 * inside the slot's window. Phones get the "continue on a laptop" screen.
 */
async function Start({ params }: { params: Params }) {
  const { code } = await params;
  const here = `/qualify/${code}/start`;
  const user = await requireUser(here);
  if (!user.name) redirect(signInHref(here));

  const booking = await getBookingByCode(user.id, code);
  if (!booking) notFound();
  if (booking.mode !== "ONLINE" || booking.status !== "BOOKED")
    redirect(`/qualify/${booking.passCode}`);

  const ua = (await headers()).get("user-agent") ?? "";
  const link = `${await appOrigin()}${here}`;
  const now = new Date();
  const phase = roundPhase(booking.slotAt, booking.durationMin, now);
  const { opensAt, endsAt } = roundWindow(booking.slotAt, booking.durationMin);

  if (PHONE_UA.test(ua)) {
    return (
      <section className="pt-8">
        <span className="bg-accent-soft text-accent grid h-14 w-14 place-items-center rounded-2xl">
          <Laptop size={26} aria-hidden />
        </span>
        <h1 className="text-fg mt-5 text-[28px] leading-tight font-bold tracking-tight">
          Continue on a laptop
        </h1>
        <p className="text-subtle mt-2 text-[16px] leading-relaxed">
          The Qualification round runs on LineupX, which needs a laptop or desktop with a webcam.
          Open this link there, signed in with the same mobile number.
        </p>
        <div className="border-line bg-surface mt-6 rounded-2xl border p-4">
          <p className="text-subtle text-sm font-semibold">Your link</p>
          <p className="text-fg mt-1 font-mono text-[15px] break-all">{link}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {user.email && <EmailLinkButton passCode={booking.passCode} />}
            <CopyLinkButton url={link} />
          </div>
        </div>
        <p className="text-subtle mt-4 text-[15px]">
          Your slot: {formatIstDay(booking.slotAt)}, {formatIstTime(booking.slotAt)} IST. The link
          works from {formatIstTime(opensAt)}.
        </p>
        <Link
          href={`/qualify/${booking.passCode}`}
          className="border-line text-fg hover:bg-canvas mt-6 block rounded-2xl border py-3.5 text-center text-[16px] font-semibold"
        >
          Back to booking
        </Link>
      </section>
    );
  }

  return (
    <section className="pt-8">
      <span className="bg-accent-soft text-accent grid h-14 w-14 place-items-center rounded-2xl">
        {phase === "open" ? (
          <MonitorCheck size={26} aria-hidden />
        ) : (
          <Clock3 size={26} aria-hidden />
        )}
      </span>

      {phase === "upcoming" && (
        <>
          <h1 className="text-fg mt-5 text-[28px] leading-tight font-bold tracking-tight">
            Your round opens at {formatIstTime(opensAt)}
          </h1>
          <p className="text-subtle mt-2 text-[16px] leading-relaxed">
            {formatIstDay(booking.slotAt)}. Come back to this page then; the start button appears
            here {Math.round((booking.slotAt.getTime() - opensAt.getTime()) / 60_000)} minutes
            before your {formatIstTime(booking.slotAt)} slot.
          </p>
          <ul className="text-fg mt-6 space-y-2 text-[15px]">
            <li>Use Chrome or Edge on a laptop or desktop.</li>
            <li>Keep your webcam on and sit somewhere quiet.</li>
            <li>Have {booking.durationMin} minutes free without breaks.</li>
          </ul>
        </>
      )}

      {phase === "open" && (
        <>
          <h1 className="text-fg mt-5 text-[28px] leading-tight font-bold tracking-tight">
            Your round is open
          </h1>
          <p className="text-subtle mt-2 text-[16px] leading-relaxed">
            {booking.questions} questions, {booking.durationMin} minutes. It closes at{" "}
            {formatIstTime(endsAt)}. Booking pass {booking.passCode}.
          </p>
          {env.LINEUPX_TEST_URL ? (
            <a
              href={`${env.LINEUPX_TEST_URL}${env.LINEUPX_TEST_URL.includes("?") ? "&" : "?"}ref=${encodeURIComponent(booking.passCode)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-accent mt-6 flex h-13 items-center justify-center gap-2 rounded-2xl text-[17px] font-semibold text-white"
            >
              Start on LineupX
              <ArrowUpRight size={18} aria-hidden />
            </a>
          ) : (
            <p className="bg-canvas text-fg mt-6 rounded-2xl p-4 text-[15px] leading-relaxed">
              The LineupX link isn&apos;t connected yet. Contact support@pwskills.com with your
              booking pass and we&apos;ll get you in.
            </p>
          )}
        </>
      )}

      {phase === "ended" && (
        <>
          <h1 className="text-fg mt-5 text-[28px] leading-tight font-bold tracking-tight">
            This round has ended
          </h1>
          <p className="text-subtle mt-2 text-[16px] leading-relaxed">
            Results are yet to be declared. They usually come in 3 to 5 working days, on your
            Passport tab and by email.
          </p>
        </>
      )}

      <Link
        href={`/qualify/${booking.passCode}`}
        className="border-line text-fg hover:bg-canvas mt-6 block rounded-2xl border py-3.5 text-center text-[16px] font-semibold"
      >
        Back to booking
      </Link>
    </section>
  );
}

export default function StartPage({ params }: { params: Params }) {
  return (
    <ApplyShell>
      <Start params={params} />
    </ApplyShell>
  );
}
