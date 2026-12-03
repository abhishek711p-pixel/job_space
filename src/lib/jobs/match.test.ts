import { describe, expect, it } from "vitest";
import {
  buildSignals,
  canRecommend,
  explainMatch,
  roleTerms,
  skillKeysOf,
  strengthOf,
  type SignalInput,
} from "@/lib/jobs/match";

const base: SignalInput = {
  profileSkills: [],
  passportSkills: [],
  targetRole: null,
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

  it("uses the target role first, then past titles", () => {
    const s = buildSignals({
      ...base,
      targetRole: "Data Analyst",
      experienceTitles: ["Sales Executive", "Data Analyst"],
    });
    expect(s.roles).toEqual(["data analyst", "sales executive"]);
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
        roleMatch: true,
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
      "Close to your role",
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
        roleMatch: false,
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
