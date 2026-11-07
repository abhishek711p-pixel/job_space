import { describe, expect, it } from "vitest";
import { clampLevel, jobEligibility } from "@/lib/qualify/eligibility";

describe("jobEligibility", () => {
  it("lets equal or higher levels apply", () => {
    expect(jobEligibility(2, 2).eligible).toBe(true);
    expect(jobEligibility(1, 3).eligible).toBe(true);
  });

  it("blocks lower levels and says what's needed", () => {
    const result = jobEligibility(3, 2);
    expect(result.eligible).toBe(false);
    expect(result.need).toBe(3);
    expect(result.have).toBe(2);
  });

  it("keeps levels between 1 and 3", () => {
    expect(clampLevel(0)).toBe(1);
    expect(clampLevel(7)).toBe(3);
  });
});
