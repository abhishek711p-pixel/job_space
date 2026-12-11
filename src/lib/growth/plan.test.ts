import { describe, expect, it } from "vitest";
import { buildGrowthPlan, jobSkills, skillKey, type JobAsk } from "./plan";
import { PW_SKILLS_COURSES } from "./pwskills-courses";

const frontend: JobAsk = {
  title: "Frontend Engineer",
  category: "Tech",
  skills: ["React", "TypeScript", "Next.js", "REST APIs"],
};

describe("growth plan", () => {
  it("uses only the admin's skills, in the admin's spelling, without blanks or repeats", () => {
    expect(jobSkills({ skills: ["SEO", " seo ", "", "Google  Analytics", "Power-BI"] })).toEqual([
      "SEO",
      "Google Analytics",
      "Power-BI",
    ]);
  });

  it("matches the learner's skills whatever the spelling, case or punctuation", () => {
    expect(skillKey("Power-BI")).toBe(skillKey("power bi"));
    expect(skillKey("reactjs")).toBe(skillKey("React"));
    expect(skillKey("Knife Skills")).toBe(skillKey("knife skills"));
    expect(skillKey("C")).not.toBe(skillKey("C++"));
    expect(skillKey("C++")).not.toBe(skillKey("C#"));
  });

  it("splits the job's skills into on the profile and not yet, per learner", () => {
    const a = buildGrowthPlan(frontend, { skills: ["reactjs", "next js"] });
    expect(a.matched).toEqual(["React", "Next.js"]);
    expect(a.notOnProfile).toEqual(["TypeScript", "REST APIs"]);

    const b = buildGrowthPlan(frontend, { skills: [] });
    expect(b.matched).toEqual([]);
    expect(b.notOnProfile).toEqual(frontend.skills);
  });

  it("works with skills the dictionary does not know", () => {
    const plan = buildGrowthPlan(
      { title: "Chef", category: "Hospitality", skills: ["Knife skills", "Food plating"] },
      { skills: ["knife Skills"] },
    );
    expect(plan.matched).toEqual(["Knife skills"]);
    expect(plan.notOnProfile).toEqual(["Food plating"]);
    expect(plan.courses).toEqual([]);
    expect(plan.comparable).toBe(true);
  });

  it("recommends the course that covers the missing skills first, named as the admin wrote them", () => {
    const plan = buildGrowthPlan(frontend, { skills: ["React"] });
    expect(plan.courses[0]?.course.id).toBe("full-stack");
    expect(plan.courses[0]?.covers).toEqual(expect.arrayContaining(["TypeScript", "Next.js"]));
  });

  it("changes the courses when the learner's skills change", () => {
    const job: JobAsk = {
      title: "SEO Executive",
      category: "Marketing",
      skills: ["SEO", "Google Analytics", "Power BI"],
    };
    const missingAll = buildGrowthPlan(job, { skills: [] });
    expect(missingAll.courses[0]?.covers).toEqual(expect.arrayContaining(["SEO"]));
    const hasSeo = buildGrowthPlan(job, { skills: ["seo"] });
    expect(hasSeo.courses.length).toBeGreaterThan(0);
    for (const c of hasSeo.courses) {
      expect(c.covers.some((s) => s === "Google Analytics" || s === "Power BI")).toBe(true);
    }
    const hasAll = buildGrowthPlan(job, { skills: ["seo", "google analytics", "power bi"] });
    expect(hasAll.notOnProfile).toEqual([]);
    for (const c of hasAll.courses) expect(c.covers.length).toBeGreaterThan(0);
  });

  it("leaves out courses that only share one unrelated skill", () => {
    const plan = buildGrowthPlan(
      { ...frontend, skills: [...frontend.skills, "Git"] },
      { skills: ["React"] },
    );
    const ids = plan.courses.map((c) => c.course.id);
    expect(ids).not.toContain("devops-cloud");
    expect(ids).not.toContain("decode-java-dsa");
  });

  it("picks data courses for a data analyst job", () => {
    const plan = buildGrowthPlan(
      { title: "Data Analyst", category: null, skills: ["SQL", "Excel", "Power BI"] },
      { skills: ["Excel"] },
    );
    const ids = plan.courses.map((c) => c.course.id);
    expect(ids[0]).toMatch(/data-analytics|power-bi/);
    expect(ids).not.toContain("full-stack");
  });

  it("has nothing to compare when the admin entered no skills", () => {
    const plan = buildGrowthPlan(
      { title: "Data Analyst", category: null, skills: [] },
      { skills: ["SQL"] },
    );
    expect(plan.comparable).toBe(false);
    expect(plan.matched).toEqual([]);
    expect(plan.notOnProfile).toEqual([]);
    for (const c of plan.courses) expect(c.covers).toEqual([]);
  });

  it("every catalog course has a pwskills.com https link and a thumbnail", () => {
    for (const c of PW_SKILLS_COURSES) {
      expect(c.url.startsWith("https://pwskills.com/")).toBe(true);
      expect(c.image).toMatch(/^https:\/\//);
    }
  });
});
