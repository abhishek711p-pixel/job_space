import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { ArrowUpRight, Clock3, Laptop, MonitorCheck } from "lucide-react";
import ApplyShell from "@/components/apply/ApplyShell";
import LaunchAssessment from "@/components/qualify/LaunchAssessment";
import { emailEnabled } from "@/lib/email";
import { CopyLinkButton, EmailLinkButton } from "@/components/qualify/TicketActions";
import { requireUser } from "@/lib/auth/session";
import { signInHref } from "@/lib/auth/next-path";
import { appOrigin } from "@/lib/app-url";
import { env } from "@/lib/env";
import { getBookingByCode } from "@/lib/services/qualify";
import { checkOwnResultSoon, getTestLink, lineupxRound, lineupxReturnUrl, type TestLinkView } from "@/lib/services/lineupx-rounds";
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
  if (!booking.jobId) redirect("/jobs");
  const canOpenRound = booking.mode === "ONLINE" || Boolean(booking.lineupxAssessmentId) || (await lineupxRound(booking.mode)) !== null;
  if (!canOpenRound || booking.status !== "BOOKED")
    redirect(`/qualify/${booking.passCode}`);

  const ua = (await headers()).get("user-agent") ?? "";
  const link = `${await appOrigin()}${here}`;
  const now = new Date();
  const earlyMin = cms.rules.linkOpensEarlyMinutes;
  const phase = roundPhase(booking.slotAt, booking.durationMin, now, earlyMin);
  if (phase === "ended") redirect(`/qualify/${booking.passCode}/result`);
  const { endsAt } = roundWindow(booking.slotAt, booking.durationMin, earlyMin);
  const testLink: TestLinkView | null =
    phase === "open" && !PHONE_UA.test(ua)
      ? await getTestLink(user.id, booking.id, now)
      : null;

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
          Your slot: {formatIstDay(booking.slotAt)}, {formatIstTime(booking.slotAt)} IST.
          {earlyMin > 0 ? ` The test link opens ${earlyMin} minutes before the slot.` : " The test link opens at the scheduled time."}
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
            Your round is scheduled for {formatIstTime(booking.slotAt)} IST
          </h1>
          <p className="text-subtle mt-2 text-[16px] leading-relaxed">
            {formatIstDay(booking.slotAt)}. {earlyMin > 0
              ? `The start button appears ${earlyMin} minutes before your scheduled slot.`
              : "The start button appears at your scheduled time."}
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
            Your slot: {formatIstTime(booking.slotAt)} IST. {booking.questions} questions, {booking.durationMin} minutes.
            It closes at {formatIstTime(endsAt)} IST. Booking pass {booking.passCode}.
          </p>
          {testLink && (testLink.kind !== "off" || !env.LINEUPX_TEST_URL || booking.jobId || booking.requestedSkills.length > 0) ? (
            <TestLinkBlock link={testLink} passCode={booking.passCode} />
          ) : env.LINEUPX_TEST_URL && !booking.jobId && booking.requestedSkills.length === 0 ? (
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

function TestLinkBlock({ link, passCode }: { link: TestLinkView; passCode: string }) {
  if (link.kind === "ok") {
    return (
      <>
        <LaunchAssessment url={link.url} resultPath={`/qualify/${passCode}/result`} providerReturn={Boolean(lineupxReturnUrl(passCode))} />
      </>
    );
  }
  if (link.kind === "submitted") return <p className="text-success mt-6">Test completed. Your result is awaiting publication.</p>;
  const text =
    link.kind === "no_account"
      ? `The assessment account could not be created. Contact ${SUPPORT} with your booking pass.`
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
