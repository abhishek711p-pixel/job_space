import "server-only";
import { buildIcs } from "@/lib/qualify/ics";
import { roundFormatFor } from "@/lib/qualify/rules";
import type { CmsConfig } from "@/lib/cms/types";
import type { Booking } from "@/lib/services/qualify";

/** The calendar event for a booked round, the same everywhere it is offered. */
export function roundEvent(booking: Booking, link: string, cms: CmsConfig) {
  const centre = booking.centre;
  const format = roundFormatFor(cms.rules, cms.levels)[booking.mode];
  return {
    start: booking.slotAt,
    minutes: booking.durationMin,
    title: "PW Qualification round",
    location: centre ? `${centre.name}, ${centre.address}` : "Online (laptop or desktop)",
    description: [
      `${format.title}. ${booking.questions} questions, ${booking.durationMin} min.`,
      `Booking pass: ${booking.passCode}`,
      centre ? "Bring a government photo ID. Arrive 20 minutes early." : `Test link: ${link}`,
    ].join("\n"),
  };
}

export function roundUid(booking: Pick<Booking, "id">): string {
  return `${booking.id}@jobspace.pwskills`;
}

/**
 * The round as a calendar invitation to the email the learner signed up with, so it
 * goes into that email account's own calendar. Null when email can't be sent.
 */
export function roundInvite(
  booking: Booking,
  link: string,
  cms: CmsConfig,
  to: string,
  organizer: string | null,
  method: "REQUEST" | "CANCEL" = "REQUEST",
) {
  if (!organizer) return undefined;
  return {
    method,
    filename: `qualification-round-${booking.passCode}.ics`,
    content: buildIcs({
      uid: roundUid(booking),
      ...roundEvent(booking, link, cms),
      invite: { method, organizer, attendee: to },
    }),
  };
}
