import { describe, expect, it, vi } from "vitest";
import {
  sectionScoresFrom,
  attemptInWindow,
  istIso,
  readResultBody,
  readState,
  requestTestLink,
  type Attempt,
} from "./assessments";

describe("readState", () => {
  it("reads the four states LineupX sends", () => {
    expect(readState("not started")).toBe("not_started");
    expect(readState("in progress")).toBe("in_progress");
    expect(readState("being evaluated")).toBe("evaluating");
    expect(readState("completed")).toBe("completed");
    expect(readState("something else")).toBe("unknown");
  });
});

describe("readResultBody", () => {
  it("reads an attempt", () => {
    const r = readResultBody({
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

  it("survives an empty body", () => {
    expect(readResultBody(null)).toEqual({ state: "unknown", attempts: [] });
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

describe("sectionScoresFrom", () => {
  it("keeps every section under its own name, with its own score", () => {
    const a = attempt({
      percent: 77.5,
      sections: [
        { name: "SQL", percent: 80.4 },
        { name: "React", percent: 60 },
        { name: "DSA", percent: 70 },
        { name: "Next.js", percent: 100 },
      ],
    });
    expect(sectionScoresFrom(a)).toEqual({
      areas: [
        { label: "SQL", score: 80 },
        { label: "React", score: 60 },
        { label: "DSA", score: 70 },
        { label: "Next.js", score: 100 },
      ],
      overall: 78,
    });
  });

  it("leaves out sections without a score and repeats", () => {
    const a = attempt({
      percent: 50,
      sections: [
        { name: "SQL", percent: 50 },
        { name: "sql", percent: 90 },
        { name: "Essay", percent: null },
      ],
    });
    expect(sectionScoresFrom(a)?.areas).toEqual([{ label: "SQL", score: 50 }]);
  });

  it("averages the sections when the test has no overall percentage", () => {
    const a = attempt({
      percent: null,
      sections: [
        { name: "SQL", percent: 40 },
        { name: "DSA", percent: 81 },
      ],
    });
    expect(sectionScoresFrom(a)?.overall).toBe(61);
  });

  it("gives only the overall score when the test has no sections", () => {
    expect(sectionScoresFrom(attempt({ percent: 62.5, sections: [] }))).toEqual({
      areas: [],
      overall: 63,
    });
  });

  it("gives nothing without any percentage", () => {
    expect(sectionScoresFrom(attempt({ percent: null, sections: [] }))).toBeNull();
  });
});

describe("istIso", () => {
  it("writes India time with its offset", () => {
    expect(istIso(new Date("2026-12-01T04:30:00Z"))).toBe("2026-12-01T10:00:00+05:30");
  });
});

describe("requestTestLink refusals", () => {
  const cfg = { baseUrl: "https://lx.test", key: "k", agencyId: "a" };
  const input = {
    email: "a@b.co",
    assessmentId: "64b000000000000000000002",
    slotStart: new Date("2026-12-01T04:30:00Z"),
    slotEnd: new Date("2026-12-01T05:30:00Z"),
  };
  const reply = (status: number, body: unknown) =>
    vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));

  it("tells a missing learner from a wrong test id", async () => {
    reply(404, { code: "LEARNER_NOT_FOUND", message: "no learner" });
    expect((await requestTestLink(cfg, input)).kind).toBe("no_account");
    reply(404, { code: "ASSESSMENT_NOT_FOUND", message: "no test" });
    expect(await requestTestLink(cfg, input)).toEqual({
      kind: "bad",
      code: "ASSESSMENT_NOT_FOUND",
      message: "no test",
    });
  });

  it("reads a wrong key and a link", async () => {
    reply(401, { code: "UNAUTHORIZED", message: "bad key" });
    expect((await requestTestLink(cfg, input)).kind).toBe("auth");
    reply(200, {
      data: { test_url: "https://x.test/t", valid_until: "2026-12-01T11:00:00+05:30" },
    });
    const ok = await requestTestLink(cfg, input);
    expect(ok.kind === "ok" && ok.url).toBe("https://x.test/t");
  });
});
