import { describe, expect, it } from "vitest";
import {
  APPLICATION_STATUSES,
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
