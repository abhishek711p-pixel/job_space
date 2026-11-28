import { describe, expect, it } from "vitest";
import { mergeSkills } from "./skills";

describe("mergeSkills", () => {
  it("keeps passport skills first, then adds new resume skills without repeats", () => {
    expect(mergeSkills(["SQL", "Python"], ["python", "Excel", " ", "SQL ", "Tableau"])).toEqual([
      "SQL",
      "Python",
      "Excel",
      "Tableau",
    ]);
  });

  it("stops at the limit", () => {
    expect(mergeSkills(["a", "b"], ["c", "d"], 3)).toEqual(["a", "b", "c"]);
  });
});
