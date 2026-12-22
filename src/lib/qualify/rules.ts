import { type JobRoundModeValue, type LevelValue } from "@/lib/constants";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import {
  findLevelConfig,
  isCentreOnlyLevel,
  roundModesForCmsLevel,
  sortedLevels,
} from "@/lib/cms/helpers";
import type { CmsLevelConfig, CmsRulesConfig } from "@/lib/cms/types";

export type RoundModeValue = "ONLINE" | "CENTRE";

export const ROUND_FORMAT: Record<
  RoundModeValue,
  { questions: number; minutes: number; areas: number; maxLevel: LevelValue; title: string }
> = {
  ONLINE: {
    questions: DEFAULT_CMS_CONFIG.rules.onlineRound.questions,
    minutes: DEFAULT_CMS_CONFIG.rules.onlineRound.minutes,
    areas: DEFAULT_CMS_CONFIG.rules.areaLabels.length,
    maxLevel:
      DEFAULT_CMS_CONFIG.levels.filter((l) => l.online).reduce((m, l) => Math.max(m, l.level), 1) ||
      2,
    title: DEFAULT_CMS_CONFIG.rules.onlineRound.title,
  },
  CENTRE: {
    questions: DEFAULT_CMS_CONFIG.rules.centreRound.questions,
    minutes: DEFAULT_CMS_CONFIG.rules.centreRound.minutes,
    areas: DEFAULT_CMS_CONFIG.rules.areaLabels.length,
    maxLevel: DEFAULT_CMS_CONFIG.levels[DEFAULT_CMS_CONFIG.levels.length - 1]?.level ?? 3,
    title: DEFAULT_CMS_CONFIG.rules.centreRound.title,
  },
};

export function roundFormatFor(
  rules: CmsRulesConfig = DEFAULT_CMS_CONFIG.rules,
  levels: readonly CmsLevelConfig[] = DEFAULT_CMS_CONFIG.levels,
): typeof ROUND_FORMAT {
  const sorted = sortedLevels(levels);
  const maxOnline = sorted.filter((l) => l.online).reduce((m, l) => Math.max(m, l.level), 1) || 1;
  const maxAll = sorted[sorted.length - 1]?.level ?? 3;
  return {
    ONLINE: {
      questions: rules.onlineRound.questions,
      minutes: rules.onlineRound.minutes,
      areas: rules.areaLabels.length,
      maxLevel: maxOnline,
      title: rules.onlineRound.title,
    },
    CENTRE: {
      questions: rules.centreRound.questions,
      minutes: rules.centreRound.minutes,
      areas: rules.areaLabels.length,
      maxLevel: maxAll,
      title: rules.centreRound.title,
    },
  };
}

export const AREA_LABELS = DEFAULT_CMS_CONFIG.rules.areaLabels;

export const REATTEMPT_DAYS = DEFAULT_CMS_CONFIG.rules.reattemptDays;
export const PASSPORT_VALID_MONTHS = DEFAULT_CMS_CONFIG.rules.passportValidMonths;
export const APPLICATIONS_PER_PASSPORT = DEFAULT_CMS_CONFIG.rules.applicationsPerPassport;

const BOOKING_DAYS = DEFAULT_CMS_CONFIG.rules.bookingWindowDays;
const BOOKING_LEAD_MINUTES = DEFAULT_CMS_CONFIG.rules.bookingLeadMinutes;
export const LINK_OPENS_EARLY_MINUTES = DEFAULT_CMS_CONFIG.rules.linkOpensEarlyMinutes;

/** The level a round awards: its own level when the score reaches the pass mark, else none. */
export function levelForAttempt(
  score: number,
  target: LevelValue,
  levels: readonly CmsLevelConfig[] = DEFAULT_CMS_CONFIG.levels,
): LevelValue | null {
  return score >= findLevelConfig(levels, target).minScore ? target : null;
}

/** Levels configured with online = false run only at a PW centre. */
export function modesForLevel(
  level: LevelValue,
  levels: readonly CmsLevelConfig[] = DEFAULT_CMS_CONFIG.levels,
): RoundModeValue[] {
  return isCentreOnlyLevel(level, levels) ? ["CENTRE"] : roundModesForCmsLevel(level, levels);
}

/** Allowed round modes for a specific job, decided by the job poster. */
export function modesForJob(roundMode: JobRoundModeValue, hasCentres = true): RoundModeValue[] {
  if (roundMode === "ONLINE") return ["ONLINE"];
  if (roundMode === "CENTRE") return ["CENTRE"];
  return hasCentres ? ["ONLINE", "CENTRE"] : ["ONLINE"];
}

export function jobRoundWhereLabel(roundMode: JobRoundModeValue): string {
  if (roundMode === "ONLINE") return "Online";
  if (roundMode === "CENTRE") return "PW centre only";
  return "Online or PW centre";
}

export function toLevel(
  value: unknown,
  levels: readonly CmsLevelConfig[] = DEFAULT_CMS_CONFIG.levels,
): LevelValue | null {
  const n = Number(value);
  if (!Number.isInteger(n)) return null;
  return levels.some((l) => l.level === n) ? n : null;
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

/**
 * When the next round can be booked. The day results come out is day 1, so with 7 days
 * the wait covers that day and the six after it, and booking opens at midnight (IST) on
 * the day after the 7th. 0 days means straight away.
 */
export function reattemptOpensAt(resultAt: Date, days: number): Date {
  const shift = IST_OFFSET_MINUTES * 60_000;
  const ist = new Date(resultAt.getTime() + shift);
  const istMidnight = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()) - shift;
  return new Date(istMidnight + days * 86_400_000);
}

/** "after 7 days, counted from the day your result is out", for any number the admin sets. */
export function reattemptWait(days: number): string {
  if (days <= 0) return "as soon as your result is out";
  return `after ${days} ${days === 1 ? "day" : "days"}, counted from the day your result is out`;
}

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
 * Today and the next bookingWindowDays days. Today's times still need the booking lead
 * time, so the picker and the server agree cleanly.
 */
export function bookableDays(now: Date, count = BOOKING_DAYS): string[] {
  const today = istDayKey(now);
  return Array.from({ length: count + 1 }, (_, i) =>
    istDayKey(addDays(istInstant(today, "12:00"), i)),
  );
}

export function isSunday(dayKey: string): boolean {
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
  rules: CmsRulesConfig = DEFAULT_CMS_CONFIG.rules,
  scheduledTimes?: readonly string[],
): Slot[] {
  const closedDay = mode === "CENTRE" && isSunday(dayKey);
  const cfg = mode === "ONLINE" ? rules.onlineRound : rules.centreRound;
  const leadMin = rules.bookingLeadMinutes ?? BOOKING_LEAD_MINUTES;
  return (scheduledTimes ?? cfg.slots).map((time) => {
    const at = istInstant(dayKey, time);
    let reason: Slot["reason"] = "";
    if (closedDay && !scheduledTimes) reason = "closed";
    else if (at.getTime() - now.getTime() < leadMin * 60_000) reason = "soon";
    else if ((taken[at.toISOString()] ?? 0) >= cfg.seatsPerSlot) reason = "full";
    return { time, at, open: reason === "", reason };
  });
}

export function isBookableSlot(
  mode: RoundModeValue,
  at: Date,
  now: Date,
  seatsTaken: number,
  rules: CmsRulesConfig = DEFAULT_CMS_CONFIG.rules,
  scheduledTimes?: readonly string[],
): boolean {
  const day = istDayKey(at);
  if (!bookableDays(now, rules.bookingWindowDays).includes(day)) return false;
  const slot = slotsForDay(
    mode,
    day,
    now,
    { [at.toISOString()]: seatsTaken },
    rules,
    scheduledTimes,
  ).find((s) => s.at.getTime() === at.getTime());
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

export function roundWindow(
  slotAt: Date,
  durationMin: number,
  earlyMinutes = LINK_OPENS_EARLY_MINUTES,
) {
  return {
    opensAt: new Date(slotAt.getTime() - earlyMinutes * 60_000),
    endsAt: new Date(slotAt.getTime() + durationMin * 60_000),
  };
}

type RoundPhase = "upcoming" | "open" | "ended";

export function roundPhase(
  slotAt: Date,
  durationMin: number,
  now: Date,
  earlyMinutes = LINK_OPENS_EARLY_MINUTES,
): RoundPhase {
  const { opensAt, endsAt } = roundWindow(slotAt, durationMin, earlyMinutes);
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
  const digits = String(100_000_000 + random(900_000_000));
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

/** "16 Oct" in India time; adds the year when it isn't the current one ("16 Oct 2025"). */
export function formatIstShortDate(date: Date, now: Date = new Date()): string {
  const year = (d: Date) =>
    d.toLocaleDateString("en-IN", { year: "numeric", timeZone: "Asia/Kolkata" });
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    ...(year(date) === year(now) ? {} : { year: "numeric" }),
    timeZone: "Asia/Kolkata",
  });
}

export function formatIstDate(date: Date): string {
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}
