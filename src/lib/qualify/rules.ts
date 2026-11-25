import { LEVEL_INFO, type LevelValue } from "@/lib/constants";

export type RoundModeValue = "ONLINE" | "CENTRE";

export const ROUND_FORMAT: Record<
  RoundModeValue,
  { questions: number; minutes: number; areas: number; maxLevel: LevelValue; title: string }
> = {
  ONLINE: { questions: 20, minutes: 60, areas: 4, maxLevel: 2, title: "Online from home" },
  CENTRE: { questions: 28, minutes: 90, areas: 4, maxLevel: 3, title: "At a PW centre" },
};

export const AREA_LABELS = ["Aptitude", "Role skills", "Problem solving", "Communication"] as const;

export const REATTEMPT_DAYS = 14;
export const PASSPORT_VALID_MONTHS = 3;
export const APPLICATIONS_PER_PASSPORT = 3;

const BOOKING_DAYS = 7;
const BOOKING_LEAD_MINUTES = 120;
export const LINK_OPENS_EARLY_MINUTES = 10;

const SLOT_TIMES: Record<RoundModeValue, string[]> = {
  ONLINE: ["10:00", "12:00", "15:00", "17:00", "19:00"],
  CENTRE: ["10:00", "14:00"],
};

const SEATS_PER_SLOT: Record<RoundModeValue, number> = { ONLINE: 150, CENTRE: 30 };

/** The level a round awards: its own level when the score reaches the pass mark, else none. */
export function levelForAttempt(score: number, target: LevelValue): LevelValue | null {
  return score >= LEVEL_INFO[target].minScore ? target : null;
}

/** Level 3 rounds run only at a PW centre. */
export function modesForLevel(level: LevelValue): RoundModeValue[] {
  return level === 3 ? ["CENTRE"] : ["ONLINE", "CENTRE"];
}

export function toLevel(value: unknown): LevelValue | null {
  const n = Number(value);
  return n === 1 || n === 2 || n === 3 ? n : null;
}

export function overallScore(areas: number[]): number {
  if (areas.length === 0) return 0;
  return Math.round(areas.reduce((a, b) => a + b, 0) / areas.length);
}

export function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000);
}

const IST_OFFSET_MINUTES = 330;

export function istDayKey(date: Date): string {
  return new Date(date.getTime() + IST_OFFSET_MINUTES * 60_000).toISOString().slice(0, 10);
}

export function istInstant(dayKey: string, time: string): Date {
  const [y, m, d] = dayKey.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  return new Date(
    Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1, hh ?? 0, mm ?? 0) - IST_OFFSET_MINUTES * 60_000,
  );
}

/**
 * Today and the next 7 days. Today's times still need the booking lead time, so the
 * picker and the server agree: a time the picker shows is a time the server accepts.
 */
export function bookableDays(now: Date, count = BOOKING_DAYS): string[] {
  const today = istDayKey(now);
  return Array.from({ length: count + 1 }, (_, i) =>
    istDayKey(addDays(istInstant(today, "12:00"), i)),
  );
}

function isSunday(dayKey: string): boolean {
  return istInstant(dayKey, "12:00").getUTCDay() === 0;
}

type Slot = {
  time: string;
  at: Date;
  open: boolean;
  reason: "" | "soon" | "full" | "closed";
};

export function slotsForDay(
  mode: RoundModeValue,
  dayKey: string,
  now: Date,
  taken: Record<string, number> = {},
): Slot[] {
  const closedDay = mode === "CENTRE" && isSunday(dayKey);
  return SLOT_TIMES[mode].map((time) => {
    const at = istInstant(dayKey, time);
    let reason: Slot["reason"] = "";
    if (closedDay) reason = "closed";
    else if (at.getTime() - now.getTime() < BOOKING_LEAD_MINUTES * 60_000) reason = "soon";
    else if ((taken[at.toISOString()] ?? 0) >= SEATS_PER_SLOT[mode]) reason = "full";
    return { time, at, open: reason === "", reason };
  });
}

export function isBookableSlot(
  mode: RoundModeValue,
  at: Date,
  now: Date,
  seatsTaken: number,
): boolean {
  const day = istDayKey(at);
  if (!bookableDays(now).includes(day)) return false;
  const slot = slotsForDay(mode, day, now, { [at.toISOString()]: seatsTaken }).find(
    (s) => s.at.getTime() === at.getTime(),
  );
  return Boolean(slot?.open);
}

const FIVE_MINUTES = 5 * 60_000;

export function quickSlotAt(now: Date, minutes: number): Date {
  return new Date(Math.ceil((now.getTime() + minutes * 60_000) / FIVE_MINUTES) * FIVE_MINUTES);
}

/**
 * A test slot stays bookable for a while after the page loads, so a learner who
 * takes time over the form never sees it vanish. A stale one is moved forward.
 */
export function isQuickSlot(at: Date, now: Date, minutes: number): boolean {
  const ahead = at.getTime() - now.getTime();
  return (
    at.getTime() % FIVE_MINUTES === 0 && ahead >= -30 * 60_000 && ahead <= (minutes + 60) * 60_000
  );
}

export function roundWindow(slotAt: Date, durationMin: number) {
  return {
    opensAt: new Date(slotAt.getTime() - LINK_OPENS_EARLY_MINUTES * 60_000),
    endsAt: new Date(slotAt.getTime() + durationMin * 60_000),
  };
}

type RoundPhase = "upcoming" | "open" | "ended";

export function roundPhase(slotAt: Date, durationMin: number, now: Date): RoundPhase {
  const { opensAt, endsAt } = roundWindow(slotAt, durationMin);
  if (now < opensAt) return "upcoming";
  if (now <= endsAt) return "open";
  return "ended";
}

const CODE_CHARS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export function makePassCode(random: (n: number) => number): string {
  const pick = (n: number) =>
    Array.from({ length: n }, () => CODE_CHARS[random(CODE_CHARS.length)]).join("");
  return `QR-${pick(4)}-${pick(4)}`;
}

export function trackCode(track: string): string {
  const words = track
    .toUpperCase()
    .replace(/[^A-Z ]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const code =
    words.length >= 2 ? `${words[0]?.[0]}${words[1]?.[0]}` : (words[0]?.slice(0, 2) ?? "");
  return code.length === 2 ? code : "GN";
}

export function makeHunterId(track: string, issuedAt: Date, random: (n: number) => number): string {
  const yy = String(issuedAt.getUTCFullYear()).slice(-2);
  const digits = String(1000 + random(9000));
  return `HNT-${trackCode(track)}-${yy}-${digits}`;
}

export function formatIstDay(date: Date): string {
  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  });
}

export function formatIstTime(date: Date): string {
  return date
    .toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    })
    .replace(/\s?(am|pm)$/i, (m) => ` ${m.trim().toUpperCase()}`);
}

export function formatIstDate(date: Date): string {
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}
