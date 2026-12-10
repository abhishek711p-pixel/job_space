import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { BadgeCheck, CalendarDays, CalendarX, CircleAlert, Clock } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import AccountShell from "@/components/account/AccountShell";
import { requireUser } from "@/lib/auth/session";
import { listMyRounds, type MyRound } from "@/lib/services/my-space";
import { getQualifyState } from "@/lib/services/qualify";
import { formatIstDate, formatIstTime, roundPhase } from "@/lib/qualify/rules";

export const metadata: Metadata = { title: "Qualification | Job Space", robots: { index: false } };

function day(date: Date): string {
  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

type Row = {
  key: string;
  icon: LucideIcon;
  tone: "plain" | "good" | "bad";
  title: string;
  detail: string;
  /** Left out on a status row whose round row already links to the result. */
  action?: { href: string; label: string };
};

function rowsFor(r: MyRound, now: Date): Row[] {
  const where = r.mode === "ONLINE" ? "Online" : "PW centre";
  const place = r.mode === "ONLINE" ? "Online (proctored)" : (r.centreName ?? "PW centre");
  const round: Row = {
    key: `${r.passCode}-round`,
    icon: r.status === "CANCELLED" ? CalendarX : CalendarDays,
    tone: "plain",
    title: `Qualification round · ${where}${r.status === "CANCELLED" ? " · Cancelled" : ""}`,
    detail: `${day(r.slotAt)} · ${formatIstTime(r.slotAt)} · ${place}`,
    action: { href: `/qualify/${r.passCode}`, label: "View" },
  };
  if (r.status === "CANCELLED")
    return [{ ...round, action: { href: "/qualify/book", label: "Book again" } }];

  // Once the slot is over, the round's button opens its result page. The page says
  // "yet to be announced" until the admin declares it, then shows the score and passport.
  const result = { href: `/qualify/${r.passCode}/result`, label: "Result" };

  if (r.status === "BOOKED") {
    const ended = roundPhase(r.slotAt, r.durationMin, now) === "ended";
    if (!ended) return [round];
    return [
      { ...round, action: result },
      {
        key: `${r.passCode}-wait`,
        icon: Clock,
        tone: "plain",
        title: "Result not out yet",
        detail: "It shows here and on the result page as soon as it's declared",
      },
    ];
  }

  const when = formatIstDate(r.resultAt ?? r.slotAt);
  const attempt = r.attempt ? `Attempt ${r.attempt} · ` : "";
  if (r.status === "ABSENT") {
    return [
      { ...round, action: result },
      {
        key: `${r.passCode}-absent`,
        icon: CircleAlert,
        tone: "bad",
        title: "Missed · Not marked present",
        detail: `${attempt}${when}`,
      },
    ];
  }
  return [
    { ...round, action: result },
    r.hasPassport
      ? {
          key: `${r.passCode}-cleared`,
          icon: BadgeCheck,
          tone: "good",
          title: `Cleared · PW Job Passport issued`,
          detail: `${attempt}${when}${r.level ? ` · Level ${r.level}` : ""}${r.scorePercent != null ? ` · ${r.scorePercent}%` : ""}`,
          action: { href: "/passport", label: "View passport" },
        }
      : {
          key: `${r.passCode}-not`,
          icon: CircleAlert,
          tone: "bad",
          title: `Not cleared${r.scorePercent != null ? ` · ${r.scorePercent}%` : ""}`,
          detail: `${attempt}${when}`,
        },
  ];
}

const TONE = {
  plain: "bg-canvas text-fg",
  good: "bg-success-soft text-success",
  bad: "bg-danger-soft text-danger",
} as const;

async function Qualification() {
  const user = await requireUser("/qualification");
  const now = new Date();
  const [rounds, state] = await Promise.all([listMyRounds(user.id), getQualifyState(user.id)]);
  const rows = rounds.flatMap((r) => rowsFor(r, now));

  return (
    <>
      <h1 className="text-fg mt-4 text-[28px] font-bold tracking-tight">Qualification</h1>
      {state.nextBookableAt && !state.upcoming && (
        <p className="border-line bg-surface text-fg mt-4 flex items-center gap-3 rounded-2xl border px-4 py-3 text-[15px]">
          <Clock size={18} className="text-accent shrink-0" aria-hidden />
          <span>
            You can book your next round from{" "}
            <span className="font-semibold">{formatIstDate(state.nextBookableAt)}</span>.
          </span>
        </p>
      )}

      {rows.length === 0 ? (
        <div className="border-line bg-surface mt-6 rounded-2xl border p-8 text-center">
          <CalendarDays size={24} className="text-subtle mx-auto" aria-hidden />
          <p className="text-fg mt-3 text-[17px] font-semibold">No rounds yet</p>
          <p className="text-subtle mt-1 text-[15px]">
            One Qualification round earns your PW Job Passport.
          </p>
          <Link
            href="/qualify/book"
            className="bg-accent mt-5 inline-block rounded-xl px-5 py-3 text-[15px] font-semibold text-white"
          >
            Book a round
          </Link>
        </div>
      ) : (
        <ul className="border-line bg-surface divide-line mt-6 divide-y rounded-2xl border shadow-sm lg:mt-8">
          {rows.map((row) => {
            const Icon = row.icon;
            return (
              <li
                key={row.key}
                className="flex flex-col items-start gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-4 md:px-6"
              >
                <div className="flex w-full min-w-0 flex-1 items-center gap-3.5 sm:gap-4">
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${TONE[row.tone]}`}
                  >
                    <Icon size={18} aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-fg text-[16px] font-semibold md:text-[17px]">{row.title}</p>
                    <p className="text-subtle text-[14px] md:text-[15px]">{row.detail}</p>
                  </div>
                </div>
                {row.action ? (
                  <Link
                    href={row.action.href}
                    className={`w-full shrink-0 rounded-xl px-4 py-2 text-center text-[15px] font-semibold transition-colors sm:w-auto md:w-44 ${
                      row.action.label === "Result"
                        ? "bg-fg text-canvas hover:opacity-90"
                        : "border-line bg-surface text-fg hover:bg-canvas border"
                    }`}
                  >
                    {row.action.label}
                  </Link>
                ) : (
                  <span aria-hidden className="hidden shrink-0 sm:block md:w-44" />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export default function QualificationPage() {
  return (
    <AccountShell desktopBack={false}>
      <Qualification />
    </AccountShell>
  );
}
