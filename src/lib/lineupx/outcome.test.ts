import { describe, expect, it } from "vitest";
import { nextStep, MAX_TRIES } from "@/lib/lineupx/outcome";
import type { StudentResult } from "@/lib/lineupx/client";

const now = new Date("2026-11-14T10:00:00Z");
const ok = (score: number) => ({
  handle: "a",
  url: "",
  status: "ok" as const,
  message: "",
  score,
  headline: "",
  fetchedAt: null,
});
const result = (r: Partial<StudentResult>): StudentResult => ({
  email: "a@b.co",
  status: "synced",
  profiles: {},
  errors: {},
  message: "",
  ...r,
});

describe("nextStep", () => {
  it("keeps the score of a synced student and stops", () => {
    const s = nextStep(result({ profiles: { leetcode: ok(120), codeforces: ok(30) } }), 0, now);
    expect(s.score).toBe(150);
    expect(s.queued).toBe(false);
  });

  it("tries a site that couldn't be read again in 30 minutes", () => {
    const s = nextStep(
      result({ profiles: { leetcode: ok(120), codeforces: { ...ok(0), status: "unavailable" } } }),
      0,
      now,
    );
    expect(s.score).toBe(120);
    expect(s.queued).toBe(true);
    expect(s.nextTryAt?.toISOString()).toBe("2026-11-14T10:30:00.000Z");
  });

  it("sends a deferred student again soon, then gives up", () => {
    expect(nextStep(result({ status: "deferred" }), 0, now).queued).toBe(true);
    expect(nextStep(result({ status: "error" }), MAX_TRIES - 1, now).queued).toBe(false);
  });

  it("stops on invalid and not_found", () => {
    expect(nextStep(result({ status: "invalid" }), 0, now).queued).toBe(false);
    expect(nextStep(result({ status: "not_found" }), 0, now).queued).toBe(false);
  });
});
