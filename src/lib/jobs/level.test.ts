import { describe, expect, it } from "vitest";
import { jobLevel } from "./level";

const ft = (salaryMin: number | null, salaryMax: number | null) =>
  jobLevel({ type: "FULL_TIME", salaryMin, salaryMax })?.level;
const intern = (stipendMax: number, ppoCtcMax: number | null = null) =>
  jobLevel({ type: "INTERNSHIP", stipendMax, ppoCtcMax });

describe("jobLevel", () => {
  it("uses the top of the salary range, limits inclusive", () => {
    expect(ft(250_000, 350_000)).toBe(1);
    expect(ft(300_000, 350_001)).toBe(2);
    expect(ft(300_000, 500_000)).toBe(2);
    expect(ft(null, 600_000)).toBe(2);
    expect(ft(500_000, 600_100)).toBe(3);
    expect(ft(800_000, null)).toBe(3);
  });

  it("treats part time and contract like full time", () => {
    expect(jobLevel({ type: "CONTRACT", salaryMax: 400_000 })?.level).toBe(2);
    expect(jobLevel({ type: "PART_TIME", salaryMax: 200_000 })?.level).toBe(1);
  });

  it("uses the top of the stipend for internships", () => {
    expect(intern(10_000)?.level).toBe(1);
    expect(intern(15_000)?.level).toBe(2);
    expect(intern(20_000)?.level).toBe(2);
    expect(intern(25_000)?.level).toBe(3);
  });

  it("takes the higher of stipend and PPO", () => {
    expect(intern(10_000, 800_000)).toEqual({ level: 3, reason: "PPO up to ₹8 LPA" });
    expect(intern(10_000, 450_000)?.level).toBe(2);
    expect(intern(25_000, 300_000)).toEqual({
      level: 3,
      reason: "stipend up to ₹25,000 a month (PPO up to ₹3 LPA)",
    });
  });

  it("ignores salary on an internship and stipend on a full time job, defaulting to level 1", () => {
    expect(jobLevel({ type: "INTERNSHIP", salaryMax: 900_000 }).level).toBe(1);
    expect(jobLevel({ type: "FULL_TIME", stipendMax: 30_000 }).level).toBe(1);
  });

  it("defaults to level 1 when no pay is specified", () => {
    expect(jobLevel({ type: "FULL_TIME" }).level).toBe(1);
    expect(jobLevel({ type: "INTERNSHIP" }).level).toBe(1);
  });

  it("explains the level", () => {
    expect(jobLevel({ type: "FULL_TIME", salaryMax: 450_000 }).reason).toBe(
      "salary up to ₹4.5 LPA",
    );
  });
});
