import { describe, expect, it } from "vitest";
import { isApplicationStatus, pickPassport } from "@/lib/applications/status";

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
