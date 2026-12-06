export const APPLICATION_STATUSES = [
  "APPLIED",
  "IN_REVIEW",
  "SHORTLISTED",
  "INTERVIEW",
  "SELECTED",
  "NOT_SELECTED",
] as const;

export type ApplicationStatusValue = (typeof APPLICATION_STATUSES)[number];

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatusValue, string> = {
  APPLIED: "Applied",
  IN_REVIEW: "In review",
  SHORTLISTED: "Shortlisted",
  INTERVIEW: "Interview",
  SELECTED: "Selected",
  NOT_SELECTED: "Not selected",
};

export const APPLICATION_STATUS_HELP: Record<ApplicationStatusValue, string> = {
  APPLIED: "Sent with your passport. The company hasn't opened it yet.",
  IN_REVIEW: "The company is looking at your profile and scores.",
  SHORTLISTED: "You're on the shortlist. Expect a call or email from the company.",
  INTERVIEW: "The company wants to interview you. Check your email and phone.",
  SELECTED: "You got the job. The company will share the offer with you.",
  NOT_SELECTED: "Not this time. Your passport still works for other jobs.",
};

type StatusTone = "neutral" | "progress" | "good" | "bad";

export const APPLICATION_STATUS_TONE: Record<ApplicationStatusValue, StatusTone> = {
  APPLIED: "neutral",
  IN_REVIEW: "progress",
  SHORTLISTED: "progress",
  INTERVIEW: "progress",
  SELECTED: "good",
  NOT_SELECTED: "bad",
};

/** One segment of the three-step bar: sent, reviewed, decision. */
export type ProgressStep = "done" | "current" | "todo" | "good" | "bad";

/**
 * How far an application has moved, as three segments. Past steps are "done",
 * the step it is waiting on is "current", the rest "todo". The last segment
 * shows the outcome once there is one.
 */
export function applicationProgress(
  status: ApplicationStatusValue,
): [ProgressStep, ProgressStep, ProgressStep] {
  switch (status) {
    case "APPLIED":
      return ["current", "todo", "todo"];
    case "IN_REVIEW":
      return ["done", "current", "todo"];
    case "SHORTLISTED":
    case "INTERVIEW":
      return ["done", "done", "current"];
    case "SELECTED":
      return ["done", "done", "good"];
    case "NOT_SELECTED":
      return ["done", "done", "bad"];
  }
}

/** The steps an application moves through after it is sent, in order. */
export const APPLICATION_JOURNEY = [
  "APPLIED",
  "IN_REVIEW",
  "SHORTLISTED",
  "INTERVIEW",
  "SELECTED",
] as const satisfies readonly ApplicationStatusValue[];

export type JourneyStepState = "done" | "current" | "todo" | "selected" | "rejected";

export type JourneyStep = {
  status: ApplicationStatusValue;
  label: string;
  state: JourneyStepState;
  /** When the application reached this step; null when that was never recorded. */
  at: string | null;
};

export type StatusEvent = { status: ApplicationStatusValue; at: string };

/**
 * The application's journey for the learner, from its current status and the recorded
 * status changes (oldest first).
 *
 * - Steps up to the current one are done, the current one is highlighted, later ones wait.
 *   An admin may skip steps (Applied straight to Interview); the skipped ones count as done.
 * - Selected ends the journey on a green step.
 * - Not selected keeps the steps that were reached before it and ends on a red step in
 *   place of the rest.
 * - Each step carries the date it was last reached. Applied always has the date it was sent.
 */
export function applicationJourney(
  status: ApplicationStatusValue,
  events: StatusEvent[],
  appliedAt: string,
): JourneyStep[] {
  const lastAt = (s: ApplicationStatusValue): string | null => {
    for (let i = events.length - 1; i >= 0; i--) if (events[i]!.status === s) return events[i]!.at;
    return s === "APPLIED" ? appliedAt : null;
  };
  const rank = (s: ApplicationStatusValue) => (APPLICATION_JOURNEY as readonly string[]).indexOf(s);

  if (status === "NOT_SELECTED") {
    // The furthest step reached before the decision, from the history; Applied if none.
    let reached = 0;
    for (const e of events) {
      if (e.status === "NOT_SELECTED" || e.status === "SELECTED") continue;
      reached = Math.max(reached, rank(e.status));
    }
    return [
      ...APPLICATION_JOURNEY.slice(0, reached + 1).map((s) => ({
        status: s,
        label: APPLICATION_STATUS_LABELS[s],
        state: "done" as const,
        at: lastAt(s),
      })),
      {
        status: "NOT_SELECTED",
        label: APPLICATION_STATUS_LABELS.NOT_SELECTED,
        state: "rejected",
        at: lastAt("NOT_SELECTED"),
      },
    ];
  }

  const current = rank(status);
  return APPLICATION_JOURNEY.map((s, i) => ({
    status: s,
    label: APPLICATION_STATUS_LABELS[s],
    state: i < current ? "done" : i > current ? "todo" : s === "SELECTED" ? "selected" : "current",
    at: i <= current ? lastAt(s) : null,
  }));
}

export function isApplicationStatus(value: unknown): value is ApplicationStatusValue {
  return typeof value === "string" && (APPLICATION_STATUSES as readonly string[]).includes(value);
}

export const NOTE_MAX = 500;

export type PassportSlot = {
  id: string;
  level: number;
  applicationsTotal: number;
  used: number;
};

export function pickPassport(passports: PassportSlot[], jobLevel: number): PassportSlot | null {
  return passports.find((p) => p.level >= jobLevel && p.used < p.applicationsTotal) ?? null;
}
