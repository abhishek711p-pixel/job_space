import { describe, expect, it } from "vitest";
import { buildGrowthPlan, jobSkills, type JobAsk } from "./plan";
import { PW_SKILLS_COURSES } from "./pwskills-courses";

const frontend: JobAsk = {
  title: "Frontend Engineer",
  category: "Tech",
  skills: ["React", "TypeScript", "REST APIs"],
  tools: ["Git"],
  mustHaves: ["2 years building with Next.js"],
  goodToHaves: ["Some Tailwind CSS"],
};

describe("growth plan", () => {
  it("reads job skills from lists and must-haves, good-to-haves apart", () => {
    const { core, nice } = jobSkills(frontend);
    expect(core).toEqual(["React", "TypeScript", "REST APIs", "Git", "Next.js"]);
    expect(nice).toEqual(["Tailwind CSS"]);
  });

  it("splits matched skills from ones not on the profile, ignoring spelling", () => {
    const plan = buildGrowthPlan(frontend, { skills: ["reactjs", "git"] });
    expect(plan.matched).toEqual(["React", "Git"]);
    expect(plan.notOnProfile).toEqual(["TypeScript", "REST APIs", "Next.js"]);
    expect(plan.niceToHave).toEqual(["Tailwind CSS"]);
  });

  it("recommends the course that covers the gaps first", () => {
    const plan = buildGrowthPlan(frontend, { skills: ["React"] });
    expect(plan.courses[0]?.course.id).toBe("full-stack");
    expect(plan.courses[0]?.covers).toEqual(expect.arrayContaining(["TypeScript", "Next.js"]));
  });

  it("leaves out courses that only share one unrelated skill", () => {
    const plan = buildGrowthPlan(frontend, { skills: ["React"] });
    const ids = plan.courses.map((c) => c.course.id);
    expect(ids).not.toContain("devops-cloud");
    expect(ids).not.toContain("decode-java-dsa");
  });

  it("picks data courses for a data analyst job", () => {
    const plan = buildGrowthPlan(
      {
        title: "Data Analyst",
        category: null,
        skills: ["SQL", "Excel", "Power BI"],
        tools: [],
        mustHaves: [],
        goodToHaves: [],
      },
      { skills: ["Excel"] },
    );
    const ids = plan.courses.map((c) => c.course.id);
    expect(ids[0]).toMatch(/data-analytics|power-bi/);
    expect(ids).not.toContain("full-stack");
  });

  it("offers nothing rather than an unrelated course", () => {
    const plan = buildGrowthPlan(
      {
        title: "Chef",
        category: "Hospitality",
        skills: ["Knife skills"],
        tools: [],
        mustHaves: [],
        goodToHaves: [],
      },
      { skills: [] },
    );
    expect(plan.courses).toEqual([]);
    expect(plan.comparable).toBe(true);
  });

  it("every catalog course has a pwskills.com https link", () => {
    for (const c of PW_SKILLS_COURSES) expect(c.url.startsWith("https://pwskills.com/")).toBe(true);
  });
});
