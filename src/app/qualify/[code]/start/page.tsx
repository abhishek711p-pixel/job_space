import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { ArrowUpRight, Clock3, Laptop, MonitorCheck } from "lucide-react";
import ApplyShell from "@/components/apply/ApplyShell";
import { emailEnabled } from "@/lib/email";
import { CopyLinkButton, EmailLinkButton } from "@/components/qualify/TicketActions";
import { requireUser } from "@/lib/auth/session";
import { signInHref } from "@/lib/auth/next-path";
import { appOrigin } from "@/lib/app-url";
import { env } from "@/lib/env";
import { getBookingByCode } from "@/lib/services/qualify";
import { checkOwnResultSoon, getTestLink, lineupxRound, type TestLinkView } from "@/lib/services/lineupx-rounds";
import { prisma } from "@/lib/db";
import EmailVerify from "@/components/coding/EmailVerify";
import { formatIstDay, formatIstTime, roundPhase, roundWindow } from "@/lib/qualify/rules";
import { getPublishedCmsConfig } from "@/lib/services/cms";

export const metadata: Metadata = {
  title: "Qualification round | Job Space",
  robots: { index: false },
};

type Params = Promise<{ code: string }>;

const PHONE_UA = /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i;

async function Start({ params }: { params: Params }) {
  const { code } = await params;
  const here = `/qualify/${code}/start`;
  const user = await requireUser(here);
  if (!user.name) redirect(signInHref(here));

  await checkOwnResultSoon(user.id, code).catch(() => undefined);
  const [booking, cms] = await Promise.all([
    getBookingByCode(user.id, code),
    getPublishedCmsConfig(),
  ]);
  if (!booking) notFound();
  if (booking.status === "BOOKED" && (booking.scorePercent !== null || booking.resultNote?.startsWith("Submitted:"))) redirect(`/qualify/${booking.passCode}/result`);
  if (booking.status === "RESULT_DECLARED" || booking.status === "ABSENT")
    redirect(`/qualify/${booking.passCode}/result`);
  const onLineupx = (await lineupxRound(booking.mode)) !== null;
  if ((booking.mode !== "ONLINE" && !onLineupx) || booking.status !== "BOOKED")
    redirect(`/qualify/${booking.passCode}`);

  const ua = (await headers()).get("user-agent") ?? "";
  const link = `${await appOrigin()}${here}`;
  const now = new Date();
  const earlyMin = cms.rules.linkOpensEarlyMinutes;
  const phase = roundPhase(booking.slotAt, booking.durationMin, now, earlyMin);
  if (phase === "ended") redirect(`/qualify/${booking.passCode}/result`);
  const { opensAt, endsAt } = roundWindow(booking.slotAt, booking.durationMin, earlyMin);
  const testLink: TestLinkView | null =
    onLineupx && phase === "open" && !PHONE_UA.test(ua)
      ? await getTestLink(user.id, booking.id, now)
      : null;
  const account =
    onLineupx && phase === "upcoming"
      ? await prisma.user.findUnique({
          where: { id: user.id },
          select: { email: true, emailVerifiedAt: true },
        })
      : null;
  const needsEmail = account !== null && !(account.email && account.emailVerifiedAt);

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
          Use a laptop or desktop with a webcam. Open this link there, signed in with the same
          mobile number.
        </p>
        <div className="border-line bg-surface mt-6 rounded-2xl border p-4">
          <p className="text-subtle text-sm font-semibold">Your link</p>
          <p className="text-fg mt-1 font-mono text-[15px] break-all">{link}</p>
          <div className="mt-4 flex flex-wrap items-start gap-2">
            {user.email && emailEnabled && <EmailLinkButton passCode={booking.passCode} />}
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
          {needsEmail && (
            <div className="mt-6">
              <p className="text-fg text-[15px] font-semibold">Verify your email first</p>
              <p className="text-subtle mt-1 mb-3 text-[15px] leading-relaxed">
                Verify your PW IOI email now so your link works on the day.
              </p>
              <EmailVerify email={account?.email ?? null} verified={false} />
            </div>
          )}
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
          {testLink ? (
            <TestLinkBlock link={testLink} />
          ) : env.LINEUPX_TEST_URL ? (
            <a
              href={`${env.LINEUPX_TEST_URL}${env.LINEUPX_TEST_URL.includes("?") ? "&" : "?"}ref=${encodeURIComponent(booking.passCode)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-accent mt-6 flex h-13 items-center justify-center gap-2 rounded-2xl text-[17px] font-semibold text-white"
            >
              Start qualification round
              <ArrowUpRight size={18} aria-hidden />
            </a>
          ) : (
            <p className="bg-canvas text-fg mt-6 rounded-2xl p-4 text-[15px] leading-relaxed">
              The test link isn&apos;t connected yet. Contact {cms.content.footer.supportEmail} with
              your booking pass and we&apos;ll get you in.
            </p>
          )}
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

const SUPPORT = "support@pwskills.com";

function TestLinkBlock({ link }: { link: TestLinkView }) {
  if (link.kind === "ok") {
    return (
      <>
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          referrerPolicy="no-referrer"
          className="bg-accent mt-6 flex h-13 items-center justify-center gap-2 rounded-2xl text-[17px] font-semibold text-white"
        >
          Start qualification round
          <ArrowUpRight size={18} aria-hidden />
        </a>
        <p className="text-subtle mt-3 text-sm leading-relaxed">
          This link signs you in, so don&apos;t share it. You&apos;ll come back here for your
          result.
        </p>
      </>
    );
  }
  if (link.kind === "submitted") return <p className="text-success mt-6">Test completed. Your result is awaiting publication.</p>;
  if (link.kind === "verify_email") {
    return (
      <div className="mt-6">
        <p className="text-fg text-[15px] font-semibold">Verify your email to start</p>
        <p className="text-subtle mt-1 mb-3 text-[15px] leading-relaxed">
          Your round opens using the email registered with your PW IOI account.
        </p>
        <EmailVerify email={link.email} verified={false} />
      </div>
    );
  }
  const text =
    link.kind === "no_account"
      ? `No active PW IOI account was found for ${link.email}, or its profile isn't complete. Complete your profile with this email, or write to ${SUPPORT} with your booking pass.`
      : link.kind === "error"
        ? `${link.message} If it keeps failing, write to ${SUPPORT} with your booking pass.`
        : `The test link isn't connected yet. Write to ${SUPPORT} with your booking pass.`;
  return (
    <p role="alert" className="bg-canvas text-fg mt-6 rounded-2xl p-4 text-[15px] leading-relaxed">
      {text}
    </p>
  );
}

export default function StartPage({ params }: { params: Params }) {
  return (
    <ApplyShell>
      <Start params={params} />
    </ApplyShell>
  );
}
