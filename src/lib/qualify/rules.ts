/**
 * Qualification round rules. One place, pure, unit tested.
 *
 * - Level 1 and 2: online from home or at a PW centre.
 * - Level 3: PW centre only. An online round tops out at Level 2.
 * - The passport is valid for 3 months from the result, for 3 applications.
 * - A new round can be booked 14 days after the last one.
 * - The round runs on a laptop or desktop only.
 */
import { LEVEL_INFO, type LevelValue } from "@/lib/constants";

export type RoundModeValue = "ONLINE" | "CENTRE";

export const ROUND_FORMAT: Record<
  RoundModeValue,
  { questions: number; minutes: number; areas: number; maxLevel: LevelValue; title: string }
> = {
  ONLINE: { questions: 20, minutes: 60, areas: 4, maxLevel: 2, title: "Online from home" },
  CENTRE: { questions: 28, minutes: 90, areas: 4, maxLevel: 3, title: "At a PW centre" },
};

/** The four areas every round scores. */
export const AREA_LABELS = ["Aptitude", "Role skills", "Problem solving", "Communication"] as const;

export const REATTEMPT_DAYS = 14;
export const PASSPORT_VALID_MONTHS = 3;
/** Applications a passport allows, online or centre. Then a new round is needed. */
export const APPLICATIONS_PER_PASSPORT = 3;

/** Days ahead a learner can book, starting tomorrow. */
export const BOOKING_DAYS = 7;
/** A slot closes this long before it starts. */
export const BOOKING_LEAD_MINUTES = 120;
/** The test link opens this many minutes before the slot. */
export const LINK_OPENS_EARLY_MINUTES = 10;

/** Slot start times, India time (IST), as "HH:MM". */
export const SLOT_TIMES: Record<RoundModeValue, string[]> = {
  ONLINE: ["10:00", "12:00", "15:00", "17:00", "19:00"],
  CENTRE: ["10:00", "14:00"],
};

/** Seats per slot. Online is per slot overall, centre is per centre. */
export const SEATS_PER_SLOT: Record<RoundModeValue, number> = { ONLINE: 150, CENTRE: 30 };

/** The level a score earns in this kind of round, or null when it doesn't qualify. */
export function levelForScore(score: number, mode: RoundModeValue): LevelValue | null {
  const levels: LevelValue[] = [3, 2, 1];
  for (const level of levels) {
    if (score >= LEVEL_INFO[level].minScore && level <= ROUND_FORMAT[mode].maxLevel) return level;
  }
  return null;
}

/** Overall score from area scores, rounded. */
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

// ── India time ───────────────────────────────────────────

const IST_OFFSET_MINUTES = 330;

/** "2026-11-08" for the IST calendar day of an instant. */
export function istDayKey(date: Date): string {
  return new Date(date.getTime() + IST_OFFSET_MINUTES * 60_000).toISOString().slice(0, 10);
}

/** The instant for an IST day and "HH:MM". */
export function istInstant(dayKey: string, time: string): Date {
  const [y, m, d] = dayKey.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  return new Date(
    Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1, hh ?? 0, mm ?? 0) - IST_OFFSET_MINUTES * 60_000,
  );
}

export function bookableDays(now: Date, count = BOOKING_DAYS): string[] {
  const today = istDayKey(now);
  return Array.from({ length: count }, (_, i) =>
    istDayKey(addDays(istInstant(today, "12:00"), i + 1)),
  );
}

/** Centres are closed on Sundays. */
export function isSunday(dayKey: string): boolean {
  return istInstant(dayKey, "12:00").getUTCDay() === 0;
}

export type Slot = {
  time: string;
  at: Date;
  open: boolean;
  reason: "" | "soon" | "full" | "closed";
};

/**
 * Slots for one day. `taken` maps an ISO start time to seats already booked
 * (for the chosen centre when the round is at a centre).
 */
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

// ── Local testing ────────────────────────────────────────

const FIVE_MINUTES = 5 * 60_000;

/** The test slot: `minutes` from now, on the next 5 minute mark. */
export function quickSlotAt(now: Date, minutes: number): Date {
  return new Date(Math.ceil((now.getTime() + minutes * 60_000) / FIVE_MINUTES) * FIVE_MINUTES);
}

/** A test slot the booking page could have shown a little while ago. */
export function isQuickSlot(at: Date, now: Date, minutes: number): boolean {
  const ahead = at.getTime() - now.getTime();
  return at.getTime() % FIVE_MINUTES === 0 && ahead >= 60_000 && ahead <= (minutes + 10) * 60_000;
}

/** When the test link works, and when the round is over. */
export function roundWindow(slotAt: Date, durationMin: number) {
  return {
    opensAt: new Date(slotAt.getTime() - LINK_OPENS_EARLY_MINUTES * 60_000),
    endsAt: new Date(slotAt.getTime() + durationMin * 60_000),
  };
}

export type RoundPhase = "upcoming" | "open" | "ended";

export function roundPhase(slotAt: Date, durationMin: number, now: Date): RoundPhase {
  const { opensAt, endsAt } = roundWindow(slotAt, durationMin);
  if (now < opensAt) return "upcoming";
  if (now <= endsAt) return "open";
  return "ended";
}

// ── Codes ────────────────────────────────────────────────

/** No 0/O or 1/I/L, so codes read cleanly off a phone. */
const CODE_CHARS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export function makePassCode(random: (n: number) => number): string {
  const pick = (n: number) =>
    Array.from({ length: n }, () => CODE_CHARS[random(CODE_CHARS.length)]).join("");
  return `QR-${pick(4)}-${pick(4)}`;
}

/** "Frontend engineering" -> "FE". Two letters, A to Z. */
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

// ── Display ──────────────────────────────────────────────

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
