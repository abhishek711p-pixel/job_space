"use server";

import { getSessionUser } from "@/lib/auth/session";
import { hitRateLimit, LIMITS, retryText } from "@/lib/rate-limit";
import { appOrigin } from "@/lib/app-url";
import { sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import {
  formatIstDate,
  formatIstDay,
  formatIstTime,
  LINK_OPENS_EARLY_MINUTES,
  ROUND_FORMAT,
  type RoundModeValue,
} from "@/lib/qualify/rules";
import {
  cancelBooking,
  createBooking,
  getBookingByCode,
  type Booking,
} from "@/lib/services/qualify";

type BookRoundResult = { ok: true; passCode: string } | { ok: false; error: string };

const BOOK_ERRORS = {
  PROFILE_INCOMPLETE: "Finish your profile before booking.",
  ALREADY_BOOKED: "You already have a round booked.",
  TOO_SOON: "You can book your next round 14 days after the last one.",
  BAD_CENTRE: "Choose a PW centre.",
  CENTRE_ONLY: "Level 3 rounds run only at a PW centre. Book a centre round.",
  SLOT_GONE: "That time is no longer open. Pick another time.",
  ALREADY_COVERED: "Your passport already covers this level. Apply straight away.",
} as const;

function bookingEmail(booking: Booking, link: string): { subject: string; text: string } {
  const when = `${formatIstDay(booking.slotAt)}, ${formatIstTime(booking.slotAt)} IST`;
  const centre = booking.centre;
  const format = ROUND_FORMAT[booking.mode];
  const lines = [
    `Your Qualification round is booked: ${when}.`,
    `${format.title} · ${booking.questions} questions · ${booking.durationMin} min.`,
    `Booking pass: ${booking.passCode}`,
    "",
    centre
      ? `Where: ${centre.name}, ${centre.address}. Bring a government photo ID and arrive 20 minutes early.`
      : `Your test link: ${link}\nIt opens ${LINK_OPENS_EARLY_MINUTES} minutes before your slot. Use a laptop or desktop; the round doesn't run on a phone.`,
    "",
    "Job Space by PW Skills",
  ];
  return {
    subject: `Booked: Qualification round on ${formatIstDate(booking.slotAt)}`,
    text: lines.join("\n"),
  };
}

export async function bookRoundAction(input: {
  mode: RoundModeValue;
  centreId: string | null;
  slotAt: string;
  jobId: string | null;
  targetLevel?: number | null;
}): Promise<BookRoundResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Your session ended. Sign in again." };

  const limited = await hitRateLimit(`booking:${user.id}`, LIMITS.bookingPerUser);
  if (!limited.ok)
    return { ok: false, error: `Too many tries. ${retryText(limited.retryInSeconds)}` };

  const mode: RoundModeValue = input.mode === "CENTRE" ? "CENTRE" : "ONLINE";
  const slotAt = new Date(String(input.slotAt));
  if (Number.isNaN(slotAt.getTime())) return { ok: false, error: "Pick a time." };

  const result = await createBooking({
    userId: user.id,
    mode,
    centreId: typeof input.centreId === "string" ? input.centreId : null,
    slotAt,
    jobId: typeof input.jobId === "string" && input.jobId ? input.jobId : null,
    targetLevel: typeof input.targetLevel === "number" ? input.targetLevel : null,
  });
  if (!result.ok) {
    return {
      ok: false,
      error:
        result.error === "TOO_SOON" && result.until
          ? `You can book your next round from ${formatIstDate(result.until)}.`
          : BOOK_ERRORS[result.error],
    };
  }

  if (user.email) {
    const link = `${await appOrigin()}/qualify/${result.booking.passCode}/start`;
    try {
      await sendEmail({ to: user.email, ...bookingEmail(result.booking, link) });
    } catch (err) {
      console.warn("[email] booking email not sent", err);
    }
  }
  return { ok: true, passCode: result.booking.passCode };
}

type EmailResult = { ok: true; to: string } | { ok: false; error: string };

const NO_EMAIL = "Email isn't set up on this server yet. Copy the link instead.";

export async function emailTestLinkAction(passCode: string): Promise<EmailResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Your session ended. Sign in again." };
  if (!user.email) return { ok: false, error: "Add an email to your profile first." };
  const limited = await hitRateLimit(`email:${user.id}`, LIMITS.emailPerUser);
  if (!limited.ok)
    return { ok: false, error: `Too many emails. ${retryText(limited.retryInSeconds)}` };
  const booking = await getBookingByCode(user.id, String(passCode));
  if (!booking || booking.mode !== "ONLINE") return { ok: false, error: "Booking not found." };

  const link = `${await appOrigin()}/qualify/${booking.passCode}/start`;
  try {
    const outcome = await sendEmail({
      to: user.email,
      subject: "Your Qualification round link",
      text: `Open this on a laptop or desktop: ${link}\nIt opens at ${formatIstTime(booking.slotAt)} IST on ${formatIstDay(booking.slotAt)}, ${LINK_OPENS_EARLY_MINUTES} minutes early.`,
    });
    if (outcome === "logged") return { ok: false, error: NO_EMAIL };
  } catch (err) {
    console.warn("[email] test link not sent", err);
    return { ok: false, error: "We couldn't send the email. Copy the link instead." };
  }
  return { ok: true, to: user.email };
}

export async function emailMockLinkAction(): Promise<EmailResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Your session ended. Sign in again." };
  if (!user.email) return { ok: false, error: "Add an email to your profile first." };
  if (!env.LINEUPX_MOCK_URL) return { ok: false, error: "Mock rounds open soon." };
  const limited = await hitRateLimit(`email:${user.id}`, LIMITS.emailPerUser);
  if (!limited.ok)
    return { ok: false, error: `Too many emails. ${retryText(limited.retryInSeconds)}` };
  try {
    const outcome = await sendEmail({
      to: user.email,
      subject: "Your free mock round",
      text: `Same format as the real round, no score saved. Open it on a laptop or desktop: ${env.LINEUPX_MOCK_URL}`,
    });
    if (outcome === "logged") return { ok: false, error: NO_EMAIL };
  } catch (err) {
    console.warn("[email] mock link not sent", err);
    return { ok: false, error: "We couldn't send the email. Try again later." };
  }
  return { ok: true, to: user.email };
}

export async function cancelBookingAction(passCode: string): Promise<{ ok: boolean }> {
  const user = await getSessionUser();
  if (!user) return { ok: false };
  return { ok: await cancelBooking(user.id, String(passCode)) };
}
