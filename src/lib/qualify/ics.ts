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
