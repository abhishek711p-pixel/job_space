import { describe, expect, it } from "vitest";
import {
  areaScoresFrom,
  attemptInWindow,
  istIso,
  readResultBody,
  readState,
  type Attempt,
} from "./assessments";

const AREAS = ["Aptitude", "Role skills", "Problem solving", "Communication"] as const;

describe("readState", () => {
  it("reads the four states however they are spelled", () => {
    expect(readState("not started")).toBe("not_started");
    expect(readState("NOT_STARTED")).toBe("not_started");
    expect(readState("in progress")).toBe("in_progress");
    expect(readState("being evaluated")).toBe("evaluating");
    expect(readState("completed")).toBe("completed");
    expect(readState("weird")).toBe("unknown");
    expect(readState(undefined)).toBe("unknown");
  });
});

describe("readResultBody", () => {
  it("reads attempts with sections as a list", () => {
    const r = readResultBody({
      status: "success",
      data: {
        state: "completed",
        attempts: [
          {
            score: 14,
            max_score: 20,
            result: "pass",
            sections: [
              { name: "Aptitude", score: 4, max_score: 5 },
              { name: "Role Skills", percentage: 60 },
            ],
            started_at: "2026-12-01T10:02:00+05:30",
            submitted_at: "2026-12-01T10:55:00+05:30",
            violations: 2,
          },
        ],
      },
    });
    expect(r.state).toBe("completed");
    expect(r.attempts[0].percent).toBe(70);
    expect(r.attempts[0].sections).toEqual([
      { name: "Aptitude", percent: 80 },
      { name: "Role Skills", percent: 60 },
    ]);
    expect(r.attempts[0].violations).toBe(2);
    expect(r.attempts[0].startedAt?.toISOString()).toBe("2026-12-01T04:32:00.000Z");
  });

  it("reads sections keyed by name and violations as a list", () => {
    const r = readResultBody({
      data: {
        state: "completed",
        attempts: [{ percentage: 55, sections: { Aptitude: 50 }, violations: [{}, {}, {}] }],
      },
    });
    expect(r.attempts[0].sections).toEqual([{ name: "Aptitude", percent: 50 }]);
    expect(r.attempts[0].violations).toBe(3);
  });

  it("survives an empty or odd body", () => {
    expect(readResultBody(null)).toEqual({ state: "unknown", attempts: [] });
    expect(readResultBody({ data: { attempts: "x" } }).attempts).toEqual([]);
  });
});

const attempt = (over: Partial<Attempt>): Attempt => ({
  percent: 60,
  score: null,
  maxScore: null,
  result: "",
  sections: [],
  startedAt: null,
  submittedAt: null,
  violations: null,
  ...over,
});

describe("attemptInWindow", () => {
  const opens = new Date("2026-12-01T04:20:00Z");
  const ends = new Date("2026-12-01T05:30:00Z");

  it("takes only an attempt started in the slot", () => {
    const old = attempt({ startedAt: new Date("2026-11-10T04:30:00Z"), percent: 90 });
    const now = attempt({ startedAt: new Date("2026-12-01T04:35:00Z"), percent: 45 });
    expect(attemptInWindow([old, now], opens, ends)?.percent).toBe(45);
    expect(attemptInWindow([old], opens, ends)).toBeNull();
  });

  it("never uses an attempt without a start time", () => {
    expect(attemptInWindow([attempt({})], opens, ends)).toBeNull();
  });

  it("prefers the latest submitted attempt in the slot", () => {
    const a = attempt({
      startedAt: new Date("2026-12-01T04:30:00Z"),
      submittedAt: new Date("2026-12-01T04:40:00Z"),
      percent: 30,
    });
    const b = attempt({
      startedAt: new Date("2026-12-01T04:45:00Z"),
      submittedAt: new Date("2026-12-01T05:20:00Z"),
      percent: 70,
    });
    expect(attemptInWindow([a, b], opens, ends)?.percent).toBe(70);
  });
});

describe("areaScoresFrom", () => {
  it("uses sections named like our areas", () => {
    const a = attempt({
      sections: [
        { name: "Communication", percent: 40 },
        { name: "aptitude", percent: 80.4 },
        { name: "Problem-solving", percent: 70 },
        { name: "ROLE SKILLS", percent: 60 },
      ],
    });
    expect(areaScoresFrom(a, AREAS)).toEqual([80, 60, 70, 40]);
  });

  it("falls back to the overall percentage for every area", () => {
    expect(areaScoresFrom(attempt({ percent: 62.5, sections: [] }), AREAS)).toEqual([
      63, 63, 63, 63,
    ]);
  });

  it("gives nothing without a percentage", () => {
    expect(areaScoresFrom(attempt({ percent: null }), AREAS)).toBeNull();
  });
});

describe("istIso", () => {
  it("writes India time with its offset", () => {
    expect(istIso(new Date("2026-12-01T04:30:00Z"))).toBe("2026-12-01T10:00:00+05:30");
  });
});
