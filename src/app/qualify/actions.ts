"use server";

import { getSessionUser } from "@/lib/auth/session";
import { hitRateLimit, LIMITS, retryText } from "@/lib/rate-limit";
import { appOrigin } from "@/lib/app-url";
import { emailEnabled, senderAddress, sendEmail } from "@/lib/email";
import { roundInvite } from "@/lib/qualify/invite";
import {
  formatIstDate,
  formatIstDay,
  formatIstTime,
  reattemptWait,
  roundFormatFor,
  toLevel,
  type RoundModeValue,
} from "@/lib/qualify/rules";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import { lineupxRound } from "@/lib/services/lineupx-rounds";
import { profileFormSchema } from "@/lib/validators/profile";
import type { CmsConfig } from "@/lib/cms/types";
import {
  cancelBooking,
  createBooking,
  getBookingByCode,
  type Booking,
} from "@/lib/services/qualify";

type BookRoundResult = { ok: true; passCode: string } | { ok: false; error: string };

function bookErrorMessage(
  err: Exclude<Awaited<ReturnType<typeof createBooking>>, { ok: true }>["error"],
  cms: CmsConfig,
  until?: Date,
): string {
  switch (err) {
    case "TOO_SOON":
      return until
        ? `You can book your next round from ${formatIstDate(until)}.`
        : `You can book your next round ${reattemptWait(cms.rules.reattemptDays)}.`;
    case "PROFILE_INCOMPLETE":
      return "Finish your profile before booking.";
    case "ALREADY_BOOKED":
      return "You already have a round booked.";
    case "BAD_CENTRE":
      return "Choose a PW centre.";
    case "CENTRE_ONLY":
      return "This round runs only at a PW centre. Book a centre round.";
    case "ONLINE_ONLY":
      return "This job's round runs online only. Book an online round.";
    case "SLOT_GONE":
      return "That time is no longer open. Pick another time.";
    case "ALREADY_COVERED":
      return "Your passport already covers this level. Apply straight away.";
  }
}

function bookingEmail(
  booking: Booking,
  link: string,
  cms: CmsConfig,
): { subject: string; text: string } {
  const when = `${formatIstDay(booking.slotAt)}, ${formatIstTime(booking.slotAt)} IST`;
  const centre = booking.centre;
  const format = roundFormatFor(cms.rules, cms.levels)[booking.mode];
  const lines = [
    `Your Qualification round is booked: ${when}.`,
    `${format.title} ${booking.questions} questions ${booking.durationMin} min.`,
    `Booking pass: ${booking.passCode}`,
    "",
    centre
      ? `Where: ${centre.name}, ${centre.address}. Bring a government photo ID and arrive 20 minutes early.`
      : `Your test link: ${link}\nIt opens ${cms.rules.linkOpensEarlyMinutes} minutes before your slot. Use a laptop or desktop; the round doesn't run on a phone.`,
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
  targetRoles?: string[];
}): Promise<BookRoundResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Your session ended. Sign in again." };

  const limited = await hitRateLimit(`booking:${user.id}`, LIMITS.bookingPerUser);
  if (!limited.ok)
    return { ok: false, error: `Too many tries. ${retryText(limited.retryInSeconds)}` };

  const mode: RoundModeValue = input.mode === "CENTRE" ? "CENTRE" : "ONLINE";
  const slotAt = new Date(String(input.slotAt));
  if (Number.isNaN(slotAt.getTime())) return { ok: false, error: "Pick a time." };

  const cms = await getPublishedCmsConfig();

  const jobId = typeof input.jobId === "string" && input.jobId ? input.jobId : null;
  const targetLevel = toLevel(input.targetLevel, cms.levels) ?? 1;
  let lineupxAssessmentId: string | undefined;
  if (!jobId && input.targetRoles !== undefined) {
    const roles = profileFormSchema.shape.targetRoles.safeParse(input.targetRoles);
    if (!roles.success || !roles.data.length) {
      return { ok: false, error: "Choose one to five target roles." };
    }
    for (const title of roles.data) {
      const round = await lineupxRound(mode, { title }, targetLevel);
      if (round) {
        lineupxAssessmentId = round.assessmentId;
        break;
      }
    }
    if (!lineupxAssessmentId) {
      return { ok: false, error: "No assessment is available for these roles at this level and round type. Try another role or round type." };
    }
  }

  const result = await createBooking({
    userId: user.id,
    mode,
    centreId: typeof input.centreId === "string" ? input.centreId : null,
    slotAt,
    jobId,
    lineupxAssessmentId,
    targetLevel,
  });
  if (!result.ok) {
    return {
      ok: false,
      error: bookErrorMessage(result.error, cms, result.until),
    };
  }

  if (user.email) {
    const link = `${await appOrigin()}/qualify/${result.booking.passCode}/start`;
    try {
      // The confirmation carries the round as an invitation, so it lands in the calendar
      // of the email the learner signed up with.
      await sendEmail({
        to: user.email,
        ...bookingEmail(result.booking, link, cms),
        icalEvent: roundInvite(result.booking, link, cms, user.email, senderAddress()),
      });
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
  const [cms, outcome] = await Promise.all([getPublishedCmsConfig(), Promise.resolve(null)]);
  void outcome;
  try {
    const sent = await sendEmail({
      to: user.email,
      subject: "Your Qualification round link",
      text: `Open this on a laptop or desktop: ${link}\nYour slot is ${formatIstTime(booking.slotAt)} IST on ${formatIstDay(booking.slotAt)}. The link opens ${cms.rules.linkOpensEarlyMinutes} minutes early.`,
    });
    if (sent === "logged") return { ok: false, error: NO_EMAIL };
  } catch (err) {
    console.warn("[email] test link not sent", err);
    return { ok: false, error: "We couldn't send the email. Copy the link instead." };
  }
  return { ok: true, to: user.email };
}

/** Puts the round in the calendar of the account's email, as an invitation. */
export async function addToCalendarAction(passCode: string): Promise<EmailResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Your session ended. Sign in again." };
  if (!user.email) return { ok: false, error: "Add an email to your profile first." };
  const notSetUp = `Email isn't set up on this server yet, so it can't be added to the calendar of ${user.email}.`;
  if (!emailEnabled) return { ok: false, error: notSetUp };
  const limited = await hitRateLimit(`email:${user.id}`, LIMITS.emailPerUser);
  if (!limited.ok)
    return { ok: false, error: `Too many emails. ${retryText(limited.retryInSeconds)}` };
  const booking = await getBookingByCode(user.id, String(passCode));
  if (!booking || booking.status !== "BOOKED") return { ok: false, error: "Booking not found." };

  const [cms, origin] = await Promise.all([getPublishedCmsConfig(), appOrigin()]);
  const link = `${origin}/qualify/${booking.passCode}/start`;
  try {
    const sent = await sendEmail({
      to: user.email,
      ...bookingEmail(booking, link, cms),
      icalEvent: roundInvite(booking, link, cms, user.email, senderAddress()),
    });
    if (sent === "logged") return { ok: false, error: notSetUp };
  } catch (err) {
    console.warn("[email] calendar invite not sent", err);
    return { ok: false, error: "We couldn't add it right now. Try again in a minute." };
  }
  return { ok: true, to: user.email };
}

export async function cancelBookingAction(passCode: string): Promise<{ ok: boolean }> {
  const user = await getSessionUser();
  if (!user) return { ok: false };
  const booking = user.email ? await getBookingByCode(user.id, String(passCode)) : null;
  const ok = await cancelBooking(user.id, String(passCode));
  // Take the round out of their email calendar too.
  if (ok && booking && user.email && emailEnabled) {
    try {
      const [cms, origin] = await Promise.all([getPublishedCmsConfig(), appOrigin()]);
      const link = `${origin}/qualify/${booking.passCode}/start`;
      await sendEmail({
        to: user.email,
        subject: `Cancelled: Qualification round on ${formatIstDate(booking.slotAt)}`,
        text: `Your Qualification round (${booking.passCode}) is cancelled. You can book a new time on Job Space.`,
        icalEvent: roundInvite(booking, link, cms, user.email, senderAddress(), "CANCEL"),
      });
    } catch (err) {
      console.warn("[email] cancellation not sent", err);
    }
  }
  return { ok };
}
