import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, CalendarDays, CalendarX, CircleAlert, Clock } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import AccountShell from "@/components/account/AccountShell";
import { requireUser } from "@/lib/auth/session";
import { listMyRounds, type MyRound } from "@/lib/services/my-space";
import { findCentre } from "@/lib/qualify/centres";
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
  action: { href: string; label: string };
};

/** One booking can show as two rows: the round itself and, once out, its result. */
function rowsFor(r: MyRound, now: Date): Row[] {
  const centre = findCentre(r.centreId);
  const where = r.mode === "ONLINE" ? "Online" : "PW centre";
  const place = r.mode === "ONLINE" ? "Online on LineupX" : (centre?.name ?? "PW centre");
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

  if (r.status === "BOOKED") {
    const ended = roundPhase(r.slotAt, r.durationMin, now) === "ended";
    if (!ended) return [round];
    return [
      round,
      {
        key: `${r.passCode}-wait`,
        icon: Clock,
        tone: "plain",
        title: "Result not out yet",
        detail: "Results are usually out within a few days",
        action: { href: `/qualify/${r.passCode}/result`, label: "View" },
      },
    ];
  }

  const when = formatIstDate(r.resultAt ?? r.slotAt);
  const attempt = r.attempt ? `Attempt ${r.attempt} · ` : "";
  if (r.status === "ABSENT") {
    return [
      round,
      {
        key: `${r.passCode}-absent`,
        icon: CircleAlert,
        tone: "bad",
        title: "Missed · Not marked present",
        detail: `${attempt}${when}`,
        action: { href: "/qualify/book", label: "Book again" },
      },
    ];
  }
  // Result declared.
  return [
    round,
    r.hasPassport
      ? {
          key: `${r.passCode}-cleared`,
          icon: BadgeCheck,
          tone: "good",
          title: `Cleared · PW JOB Passport issued`,
          detail: `${attempt}${when}${r.level ? ` · Level ${r.level}` : ""}${r.scorePercent != null ? ` · ${r.scorePercent}%` : ""}`,
          action: { href: "/passport", label: "View passport" },
        }
      : {
          key: `${r.passCode}-not`,
          icon: CircleAlert,
          tone: "bad",
          title: `Not cleared${r.scorePercent != null ? ` · ${r.scorePercent}%` : ""}`,
          detail: `${attempt}${when}`,
          action: { href: `/qualify/${r.passCode}/result`, label: "View result" },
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
  const rounds = await listMyRounds(user.id);
  const rows = rounds.flatMap((r) => rowsFor(r, now));

  return (
    <>
      <h1 className="text-fg mt-6 text-[32px] font-bold tracking-tight lg:mt-0 lg:text-[44px]">
        Qualification
      </h1>

      {rows.length === 0 ? (
        <div className="border-line bg-surface mt-6 rounded-2xl border p-8 text-center">
          <CalendarDays size={24} className="text-subtle mx-auto" aria-hidden />
          <p className="text-fg mt-3 text-[17px] font-semibold">No rounds yet</p>
          <p className="text-subtle mt-1 text-[15px]">
            One Qualification round earns your PW JOB Passport.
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
              <li key={row.key} className="flex items-center gap-4 px-4 py-4 md:px-6">
                <span
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${TONE[row.tone]}`}
                >
                  <Icon size={18} aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-fg text-[16px] font-semibold md:text-[17px]">{row.title}</p>
                  <p className="text-subtle text-[14px] md:text-[15px]">{row.detail}</p>
                </div>
                <Link
                  href={row.action.href}
                  className="border-line bg-surface text-fg hover:bg-canvas shrink-0 rounded-xl border px-4 py-2 text-center text-[15px] font-semibold transition-colors md:w-48"
                >
                  {row.action.label}
                </Link>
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
    <AccountShell section="qualification">
      <Qualification />
    </AccountShell>
  );
}
