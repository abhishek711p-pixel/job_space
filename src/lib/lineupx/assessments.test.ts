import { describe, expect, it, vi } from "vitest";
import {
  sectionScoresFrom,
  attemptInWindow,
  istIso,
  listAssessments,
  passportSkillsFromAssessment,
  pickAssessmentIdForJob,
  pickAssessmentIdForMode,
  readAssessmentListBody,
  readResultBody,
  readState,
  requestTestLink,
  type AssessmentSummary,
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

describe("readAssessmentListBody & pickAssessmentIdForMode", () => {
  const mk = (over: Partial<AssessmentSummary>): AssessmentSummary => ({
    assessmentId: "64b000000000000000000001",
    name: "Qualifier",
    type: "Technical",
    difficulty: "",
    domains: [],
    skills: [],
    sections: [],
    durationMinutes: 60,
    ready: true,
    expired: false,
    expiresOn: null,
    unlimitedAttempts: false,
    maxAttempts: 2,
    createdAt: null,
    ...over,
  });

  it("parses valid assessments and drops malformed ids", () => {
    const parsed = readAssessmentListBody({
      data: {
        assessments: [
          {
            assessment_id: "64b000000000000000000011",
            name: "Online Qualifier",
            type: "Coding",
            duration_minutes: 90,
            ready: true,
            expired: false,
            unlimited_attempts: false,
            max_attempts: 2,
            created_at: "2026-12-10T10:00:00Z",
          },
          { assessment_id: "not-an-objectid", name: "Bad", ready: true },
        ],
        pagination: { has_more: true },
      },
    });
    expect(parsed.hasMore).toBe(true);
    expect(parsed.assessments).toHaveLength(1);
    expect(parsed.assessments[0].assessmentId).toBe("64b000000000000000000011");
    expect(parsed.assessments[0].durationMinutes).toBe(90);
  });

  it("matches mode-specific names and falls back to the newest ready test", () => {
    const online = mk({ assessmentId: "64b000000000000000000011", name: "PW Online Test" });
    const centre = mk({ assessmentId: "64b000000000000000000022", name: "PW Centre Test" });
    const expired = mk({
      assessmentId: "64b000000000000000000033",
      name: "PW Online Expired",
      expired: true,
    });
    expect(pickAssessmentIdForMode([expired, centre, online], "ONLINE")).toBe(online.assessmentId);
    expect(pickAssessmentIdForMode([expired, online, centre], "CENTRE")).toBe(centre.assessmentId);

    const single = mk({ assessmentId: "64b000000000000000000044", name: "General Qualifier" });
    expect(pickAssessmentIdForMode([single], "ONLINE")).toBe(single.assessmentId);
    expect(pickAssessmentIdForMode([single], "CENTRE")).toBe(single.assessmentId);
    expect(pickAssessmentIdForMode([expired], "ONLINE")).toBeNull();
  });

  it("calls GET /Integration/Assessments/List and handles 200 and 401", async () => {
    const cfg = { baseUrl: "https://lx.test", key: "k", agencyId: "a" };
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "bad key" }), { status: 401 }),
    );
    expect((await listAssessments(cfg)).kind).toBe("auth");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            assessments: [
              {
                assessment_id: "64b000000000000000000055",
                name: "Online Qualifier",
                ready: true,
                expired: false,
              },
            ],
            pagination: { has_more: false },
          },
        }),
        { status: 200 },
      ),
    );
    const res = await listAssessments(cfg, { limit: 100 });
    expect(res.kind).toBe("ok");
    if (res.kind === "ok") {
      expect(res.assessments[0].assessmentId).toBe("64b000000000000000000055");
    }
  });

  it("matches jobs to assessments by skills, sections, domains, and title", () => {
    const fsd = mk({
      assessmentId: "64b0000000000000000000a1",
      name: "Full Stack Developer Test",
      domains: ["Software Engineering"],
      skills: ["React", "Node.js", "SQL"],
      sections: ["React", "DSA"],
    });
    const da = mk({
      assessmentId: "64b0000000000000000000a2",
      name: "Data Analyst Qualifier",
      domains: ["Data Analytics"],
      skills: ["SQL", "Python", "Power BI"],
      sections: ["SQL", "Excel"],
    });
    const dm = mk({
      assessmentId: "64b0000000000000000000a3",
      name: "Digital Marketing with AI",
      domains: ["Marketing"],
      skills: ["SEO", "Meta Ads"],
    });

    expect(
      pickAssessmentIdForJob([fsd, da, dm], "ONLINE", {
        title: "Junior Data Analyst",
        category: "Data Analytics",
        skills: ["Python", "Power BI", "SQL"],
      }),
    ).toBe(da.assessmentId);

    expect(
      pickAssessmentIdForJob([fsd, da, dm], "ONLINE", {
        title: "Frontend Engineer",
        skills: ["React", "Node.js"],
      }),
    ).toBe(fsd.assessmentId);

    expect(
      pickAssessmentIdForJob([fsd, da, dm], "ONLINE", {
        title: "Performance Marketer",
        skills: ["SEO"],
      }),
    ).toBe(dm.assessmentId);

    // Explicit job.assessmentId strictly overrides auto-matching
    expect(
      pickAssessmentIdForJob([fsd, da, dm], "ONLINE", {
        assessmentId: dm.assessmentId,
        title: "Junior Data Analyst",
        category: "Data Analytics",
        skills: ["Python", "Power BI", "SQL"],
      }),
    ).toBe(dm.assessmentId);

    expect(
      pickAssessmentIdForJob([], "ONLINE", {
        assessmentId: "64b0000000000000000000ff",
        title: "Any Role",
      }),
    ).toBe("64b0000000000000000000ff");
  });

  it("extracts verified domain and subtopic skills for passport while filtering generic labels", () => {
    expect(
      passportSkillsFromAssessment({
        domains: ["Data analyst"],
        skills: [
          "Data visualization",
          "Python & ML",
          "SQL",
          "Domain Based",
          "Aptitude Based",
          "Soft Skills",
          "data analyst",
        ],
      }),
    ).toEqual(["Data Analyst", "Data Visualization", "Python & ML", "SQL"]);

    expect(passportSkillsFromAssessment(null)).toEqual([]);
  });

  it("sends create_if_missing and name when requested on requestTestLink", async () => {
    const cfg = { baseUrl: "https://lx.test", key: "k", agencyId: "6a4df1ca6f7c2e57a6999e4f" };
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ data: { test_url: "https://x.test/public" } }), {
        status: 200,
      }),
    );
    const res = await requestTestLink(cfg, {
      email: "public.user@example.com",
      name: "Public User",
      assessmentId: "64b0000000000000000000a1",
      slotStart: new Date("2026-12-20T04:30:00Z"),
      slotEnd: new Date("2026-12-20T05:30:00Z"),
      createIfMissing: true,
    });
    expect(res.kind).toBe("ok");
    const sentBody = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body));
    expect(sentBody.create_if_missing).toBe(true);
    expect(sentBody.name).toBe("Public User");
  });
});
