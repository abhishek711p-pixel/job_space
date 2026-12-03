import { describe, expect, it } from "vitest";
import {
  buildSignals,
  canRecommend,
  explainMatch,
  matchedOnText,
  roleTerms,
  skillKeysOf,
  strengthOf,
  type SignalInput,
} from "@/lib/jobs/match";

const base: SignalInput = {
  profileSkills: [],
  passportSkills: [],
  targetRoles: [],
  experienceTitles: [],
  totalExpYears: null,
  careerStage: null,
  passportLevel: null,
  expectedCtc: null,
  workModes: [],
  city: null,
  appliedJobIds: [],
};

describe("skillKeysOf", () => {
  it("adds every spelling of a known skill", () => {
    expect(skillKeysOf(["ReactJS"])).toEqual(expect.arrayContaining(["react", "react.js"]));
  });
  it("keeps unknown skills as typed, lower case", () => {
    expect(skillKeysOf(["Tally ERP"])).toEqual(["tally erp"]);
  });
});

describe("roleTerms", () => {
  it("drops words that only say intern or trainee", () => {
    expect(roleTerms("Intern")).toBeNull();
    const terms = roleTerms("React Native Intern");
    expect(terms?.phrases).not.toContain("internship");
    expect(terms?.phrases).toContain("react native");
  });
  it("ignores grade words", () => {
    expect(roleTerms("Senior Software Engineer II")?.phrases).toContain("software engineer");
  });
});

describe("buildSignals", () => {
  it("merges profile and passport skills without duplicates", () => {
    const s = buildSignals({ ...base, profileSkills: ["react", "SQL"], passportSkills: ["React"] });
    expect(s.skills).toEqual(["React", "SQL"]);
    expect(canRecommend(s)).toBe(true);
  });

  it("matches on real skills, not soft ones", () => {
    const s = buildSignals({ ...base, profileSkills: ["SQL", "Communication", "English"] });
    expect(s.skills).toEqual(["SQL"]);
    expect(s.skillKeys).not.toContain("communication");
  });

  it("keeps soft skills when they are all there is", () => {
    expect(buildSignals({ ...base, profileSkills: ["Communication"] }).skills).toEqual([
      "Communication",
    ]);
  });

  it("treats a student with no experience as a fresher", () => {
    expect(buildSignals({ ...base, careerStage: "STUDENT" }).fresher).toBe(true);
    expect(buildSignals({ ...base, totalExpYears: 0 }).fresher).toBe(true);
    expect(buildSignals({ ...base, totalExpYears: 3 }).fresher).toBe(false);
  });

  it("keeps target roles as written and past titles apart from them", () => {
    const s = buildSignals({
      ...base,
      targetRoles: ["Data Analyst", "data analyst", "Content Researcher & Scriptwriter", "Intern"],
      experienceTitles: ["Sales Executive", "Data Analyst", "Store Manager", "Cashier"],
    });
    expect(s.targetRoles).toEqual(["Data Analyst", "Content Researcher & Scriptwriter"]);
    expect(s.pastRoles).toEqual(["sales executive", "store manager"]);
    expect(s.phrases[0]).toBe("data analyst");
  });

  it("can recommend from target roles alone", () => {
    expect(canRecommend(buildSignals({ ...base, targetRoles: ["UX Designer"] }))).toBe(true);
  });

  it("cannot recommend from an empty profile", () => {
    expect(canRecommend(buildSignals(base))).toBe(false);
  });

  it("is the same key whatever order the inputs come in", () => {
    const a = buildSignals({ ...base, profileSkills: ["SQL"], appliedJobIds: ["b", "a"] });
    const b = buildSignals({ ...base, profileSkills: ["SQL"], appliedJobIds: ["a", "b"] });
    expect(a).toEqual(b);
  });
});

describe("explainMatch", () => {
  const signals = buildSignals({
    ...base,
    profileSkills: ["React", "TypeScript", "SQL", "AWS"],
    totalExpYears: 5,
    passportLevel: 2,
    expectedCtc: 1_200_000,
  });

  it("explains a strong match in plain words", () => {
    const match = explainMatch(
      {
        id: "j1",
        score: 18,
        matchedSkills: ["React", "TypeScript", "SQL", "AWS"],
        targetRoleIndex: null,
        pastRoleMatch: true,
        expFit: true,
        levelOk: true,
        jobLevel: 2,
        payOk: true,
      },
      signals,
    );
    expect(match.label).toBe("Strong match");
    expect(match.reasons.map((r) => r.text)).toEqual([
      "Your skills: React, TypeScript, SQL +1 more",
      "Close to a role you've had",
      "Fits your 5 years of experience",
      "Pays what you expect",
    ]);
  });

  it("says which passport is needed", () => {
    const match = explainMatch(
      {
        id: "j2",
        score: 6,
        matchedSkills: ["SQL"],
        targetRoleIndex: null,
        pastRoleMatch: false,
        expFit: false,
        levelOk: false,
        jobLevel: 3,
        payOk: false,
      },
      signals,
    );
    expect(match.label).toBe("Worth a look");
    expect(match.reasons).toEqual([
      { text: "Your skills: SQL" },
      { text: "Needs a Level 3 passport", need: true, passportLevel: 3 },
    ]);
  });
});

describe("strengthOf", () => {
  it("bands scores", () => {
    expect(strengthOf(20)).toBe("strong");
    expect(strengthOf(9)).toBe("good");
    expect(strengthOf(2)).toBe("fair");
  });
});

describe("target roles", () => {
  const signals = buildSignals({
    ...base,
    profileSkills: ["SQL"],
    targetRoles: ["Data Analyst", "Business Analyst"],
  });

  it("names the target role a job matched", () => {
    const match = explainMatch(
      {
        id: "j3",
        score: 11,
        matchedSkills: ["SQL"],
        targetRoleIndex: 1,
        pastRoleMatch: false,
        expFit: false,
        levelOk: true,
        jobLevel: 1,
        payOk: false,
      },
      signals,
    );
    expect(match.reasons[1]).toEqual({ text: "Your target role: Business Analyst" });
  });

  it("says what the matches are based on", () => {
    expect(matchedOnText(["Data Analyst", "BI Analyst", "Content Writer"], ["SQL"])).toBe(
      "Roles: Data Analyst, BI Analyst +1 more. Skills: SQL.",
    );
    expect(matchedOnText([], ["SQL", "Excel", "Power BI", "Python"])).toBe(
      "Skills: SQL, Excel, Power BI +1 more.",
    );
  });
});
