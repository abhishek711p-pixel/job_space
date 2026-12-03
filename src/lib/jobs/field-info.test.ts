import { describe, expect, it } from "vitest";
import { getFieldInfo } from "./field-info";

describe("getFieldInfo('passport')", () => {
  it("explains it is not a travel passport and names the job's level", () => {
    const info = getFieldInfo("passport", { level: 3, where: "PW centre only", roundMinutes: 90 });
    expect(info.title).toBe("What is the PW Job Passport?");
    expect(info.paragraphs[0]).toContain("not a travel passport");
    expect(info.paragraphs[1]).toBe(
      "This job needs a Level 3 passport, the highest level. You get it by clearing one qualification round (PW centre only, 90 min).",
    );
    expect(info.link?.href).toBeTruthy();
  });

  it("says 'or higher' only when a higher level exists", () => {
    expect(getFieldInfo("passport", { level: 2 }).paragraphs[1]).toContain(
      "Level 2 passport or higher.",
    );
    expect(getFieldInfo("passport", { level: 3, maxLevel: 4 }).paragraphs[1]).toContain(
      "Level 3 passport or higher.",
    );
  });

  it("still reads well without job details", () => {
    const info = getFieldInfo("passport");
    expect(info.paragraphs[1]).toBe(
      "Each job asks for a passport level, set by its pay. You get it by clearing one qualification round.",
    );
  });
});
