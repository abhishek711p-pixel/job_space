import { describe, expect, it } from "vitest";
import {
  APPLICATION_STATUSES,
  applicationJourney,
  applicationProgress,
  isApplicationStatus,
  pickPassport,
} from "@/lib/applications/status";

const pass = (id: string, level: number, total: number, used: number) => ({
  id,
  level,
  applicationsTotal: total,
  used,
});

describe("pickPassport", () => {
  it("uses a passport that covers the job and has applications left", () => {
    expect(pickPassport([pass("a", 2, 3, 1)], 2)?.id).toBe("a");
  });

  it("skips one that is used up or too low", () => {
    expect(pickPassport([pass("a", 3, 3, 3), pass("b", 2, 3, 0)], 2)?.id).toBe("b");
    expect(pickPassport([pass("a", 1, 3, 0)], 2)).toBe(null);
    expect(pickPassport([], 1)).toBe(null);
  });
});

describe("isApplicationStatus", () => {
  it("knows the statuses", () => {
    expect(isApplicationStatus("SHORTLISTED")).toBe(true);
    expect(isApplicationStatus("HIRED")).toBe(false);
  });
});

describe("applicationProgress", () => {
  it("moves the current step forward with the status", () => {
    expect(applicationProgress("APPLIED")).toEqual(["current", "todo", "todo"]);
    expect(applicationProgress("IN_REVIEW")).toEqual(["done", "current", "todo"]);
    expect(applicationProgress("SHORTLISTED")).toEqual(["done", "done", "current"]);
    expect(applicationProgress("INTERVIEW")).toEqual(["done", "done", "current"]);
  });

  it("shows the outcome on the last step", () => {
    expect(applicationProgress("SELECTED")).toEqual(["done", "done", "good"]);
    expect(applicationProgress("NOT_SELECTED")).toEqual(["done", "done", "bad"]);
  });

  it("has three steps for every status", () => {
    for (const status of APPLICATION_STATUSES) expect(applicationProgress(status)).toHaveLength(3);
  });
});

const sent = "2026-12-01T05:00:00.000Z";
const view = (steps: ReturnType<typeof applicationJourney>) =>
  steps.map((s) => `${s.status}:${s.state}${s.at ? `@${s.at.slice(5, 10)}` : ""}`);

describe("application journey", () => {
  it("starts at Applied with the date it was sent", () => {
    expect(view(applicationJourney("APPLIED", [{ status: "APPLIED", at: sent }], sent))).toEqual([
      "APPLIED:current@12-01",
      "IN_REVIEW:todo",
      "SHORTLISTED:todo",
      "INTERVIEW:todo",
      "SELECTED:todo",
    ]);
  });

  it("marks the steps before the current one done, each with its date", () => {
    const events = [
      { status: "APPLIED" as const, at: sent },
      { status: "IN_REVIEW" as const, at: "2026-12-02T05:00:00.000Z" },
      { status: "SHORTLISTED" as const, at: "2026-12-04T05:00:00.000Z" },
    ];
    expect(view(applicationJourney("SHORTLISTED", events, sent))).toEqual([
      "APPLIED:done@12-01",
      "IN_REVIEW:done@12-02",
      "SHORTLISTED:current@12-04",
      "INTERVIEW:todo",
      "SELECTED:todo",
    ]);
  });

  it("counts skipped steps as done, without a date", () => {
    const events = [
      { status: "APPLIED" as const, at: sent },
      { status: "INTERVIEW" as const, at: "2026-12-05T05:00:00.000Z" },
    ];
    expect(view(applicationJourney("INTERVIEW", events, sent))).toEqual([
      "APPLIED:done@12-01",
      "IN_REVIEW:done",
      "SHORTLISTED:done",
      "INTERVIEW:current@12-05",
      "SELECTED:todo",
    ]);
  });

  it("ends on a green step when selected", () => {
    const events = [
      { status: "APPLIED" as const, at: sent },
      { status: "SELECTED" as const, at: "2026-12-09T05:00:00.000Z" },
    ];
    expect(view(applicationJourney("SELECTED", events, sent)).at(-1)).toBe(
      "SELECTED:selected@12-09",
    );
  });

  it("stops at the furthest step reached and ends on a red Not selected", () => {
    const events = [
      { status: "APPLIED" as const, at: sent },
      { status: "IN_REVIEW" as const, at: "2026-12-02T05:00:00.000Z" },
      { status: "SHORTLISTED" as const, at: "2026-12-03T05:00:00.000Z" },
      { status: "NOT_SELECTED" as const, at: "2026-12-06T05:00:00.000Z" },
    ];
    expect(view(applicationJourney("NOT_SELECTED", events, sent))).toEqual([
      "APPLIED:done@12-01",
      "IN_REVIEW:done@12-02",
      "SHORTLISTED:done@12-03",
      "NOT_SELECTED:rejected@12-06",
    ]);
  });

  it("not selected right after applying shows Applied, then Not selected", () => {
    const events = [
      { status: "APPLIED" as const, at: sent },
      { status: "NOT_SELECTED" as const, at: "2026-12-02T05:00:00.000Z" },
    ];
    expect(view(applicationJourney("NOT_SELECTED", events, sent))).toEqual([
      "APPLIED:done@12-01",
      "NOT_SELECTED:rejected@12-02",
    ]);
  });

  it("follows the current status when an admin moves it back", () => {
    const events = [
      { status: "APPLIED" as const, at: sent },
      { status: "INTERVIEW" as const, at: "2026-12-03T05:00:00.000Z" },
      { status: "IN_REVIEW" as const, at: "2026-12-04T05:00:00.000Z" },
    ];
    expect(view(applicationJourney("IN_REVIEW", events, sent))).toEqual([
      "APPLIED:done@12-01",
      "IN_REVIEW:current@12-04",
      "SHORTLISTED:todo",
      "INTERVIEW:todo",
      "SELECTED:todo",
    ]);
  });

  it("works for applications with no recorded history", () => {
    expect(view(applicationJourney("IN_REVIEW", [], sent)).slice(0, 2)).toEqual([
      "APPLIED:done@12-01",
      "IN_REVIEW:current",
    ]);
  });
});
