import { getSessionUser } from "@/lib/auth/session";
import { appOrigin } from "@/lib/app-url";
import { buildIcs, calendarLinkFor } from "@/lib/qualify/ics";
import { roundFormatFor } from "@/lib/qualify/rules";
import { getBookingByCode } from "@/lib/services/qualify";
import { getPublishedCmsConfig } from "@/lib/services/cms";

export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const user = await getSessionUser();
  if (!user) return new Response("Sign in to download this.", { status: 401 });

  const [booking, cms] = await Promise.all([
    getBookingByCode(user.id, code),
    getPublishedCmsConfig(),
  ]);
  if (!booking || booking.status !== "BOOKED") return new Response("Not found", { status: 404 });

  const centre = booking.centre;
  const link = `${await appOrigin()}/qualify/${booking.passCode}/start`;
  const format = roundFormatFor(cms.rules, cms.levels)[booking.mode];
  const event = {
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

  // Into the calendar of the email they signed in with. The .ics file only when there
  // is no email on the account, or when asked for (?file=1).
  const wantsFile = new URL(req.url).searchParams.get("file") === "1";
  const accountCalendar = wantsFile ? null : calendarLinkFor(user.email, event);
  if (accountCalendar) {
    return new Response(null, {
      status: 302,
      headers: { Location: accountCalendar, "Cache-Control": "private, no-store" },
    });
  }

  const ics = buildIcs({ uid: `${booking.id}@jobspace.pwskills`, ...event });

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="qualification-round-${booking.passCode}.ics"`,
      "Cache-Control": "private, no-store",
    },
  });
}
