function stamp(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

function escape(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function fold(line: string): string {
  const out: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    out.push(rest.slice(0, 74));
    rest = ` ${rest.slice(74)}`;
  }
  out.push(rest);
  return out.join("\r\n");
}

export function buildIcs(event: {
  uid: string;
  start: Date;
  minutes: number;
  title: string;
  location: string;
  description: string;
  now?: Date;
  /**
   * Sent as an invitation to the learner's own email: their mail service (Gmail,
   * Outlook) puts it in that account's calendar. CANCEL takes it out again.
   */
  invite?: { method: "REQUEST" | "CANCEL"; organizer: string; attendee: string };
}): string {
  const end = new Date(event.start.getTime() + event.minutes * 60_000);
  const invite = event.invite;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PW Skills//Job Space//EN",
    "CALSCALE:GREGORIAN",
    `METHOD:${invite?.method ?? "PUBLISH"}`,
    "BEGIN:VEVENT",
    `UID:${event.uid}`,
    `DTSTAMP:${stamp(event.now ?? new Date())}`,
    ...(invite
      ? [
          `ORGANIZER;CN=Job Space by PW Skills:mailto:${invite.organizer}`,
          // Already accepted, so it is added without asking the learner to reply.
          `ATTENDEE;ROLE=REQ-PARTICIPANT;PARTSTAT=ACCEPTED;RSVP=FALSE:mailto:${invite.attendee}`,
          `SEQUENCE:${invite.method === "CANCEL" ? 1 : 0}`,
          `STATUS:${invite.method === "CANCEL" ? "CANCELLED" : "CONFIRMED"}`,
        ]
      : []),
    `DTSTART:${stamp(event.start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escape(event.title)}`,
    `LOCATION:${escape(event.location)}`,
    `DESCRIPTION:${escape(event.description)}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT30M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Qualification round in 30 minutes",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .map(fold)
    .join("\r\n");
}

type CalendarEvent = {
  start: Date;
  minutes: number;
  title: string;
  location: string;
  description: string;
};

// Personal Microsoft mailboxes open Outlook on the web; every other email is taken to
// Google Calendar in that same Google account (Gmail and Google Workspace logins).
const MICROSOFT_MAIL = /@(?:outlook|hotmail|live|msn)\.[a-z.]+$/i;

/**
 * The add-event page of the calendar that belongs to the learner's signed-in email,
 * so the round lands in that account's calendar rather than a file for the device.
 * Null without an email (the .ics file is used then).
 */
export function calendarLinkFor(email: string | null, event: CalendarEvent): string | null {
  if (!email) return null;
  const end = new Date(event.start.getTime() + event.minutes * 60_000);
  if (MICROSOFT_MAIL.test(email)) {
    const q = new URLSearchParams({
      path: "/calendar/action/compose",
      rru: "addevent",
      subject: event.title,
      startdt: event.start.toISOString(),
      enddt: end.toISOString(),
      location: event.location,
      body: event.description,
      login_hint: email,
    });
    return `https://outlook.live.com/calendar/0/deeplink/compose?${q}`;
  }
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${stamp(event.start)}/${stamp(end)}`,
    location: event.location,
    details: event.description,
    // Opens the calendar of this exact Google account when several are signed in.
    authuser: email,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}
