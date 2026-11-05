import { describe, expect, it } from "vitest";
import {
  expandForSimilarity,
  expandQuery,
  MAX_PHRASES,
  normalize,
} from "@/lib/search/smart-search";

describe("normalize", () => {
  it("lowercases, strips punctuation and collapses spaces", () => {
    expect(normalize("  React   Developer!! ")).toBe("react developer");
  });

  it("keeps characters that matter in tech names", () => {
    expect(normalize("Node.js / C# / C++")).toBe("node.js / c# / c++");
  });
});

describe("expandQuery", () => {
  it("returns null for an empty query", () => {
    expect(expandQuery("   ")).toBeNull();
  });

  it("expands react developer to frontend and full stack roles", () => {
    const q = expandQuery("React Developer")!;
    expect(q.phrases).toEqual(
      expect.arrayContaining(["react developer", "frontend", "full stack"]),
    );
  });

  it("drops generic words from the required tokens", () => {
    expect(expandQuery("react developer")!.tokens).toEqual(["react"]);
  });

  it("keeps generic words when they are all the user typed", () => {
    expect(expandQuery("developer")!.tokens).toEqual(["developer"]);
  });

  it("matches whole terms only, so 'ops' does not fire inside 'shops'", () => {
    expect(expandQuery("coffee shops")!.phrases).not.toContain("operations");
  });

  it("caps the number of phrases", () => {
    const q = expandQuery("react node sql figma sales ops qa intern android")!;
    expect(q.phrases.length).toBeLessThanOrEqual(MAX_PHRASES);
  });

  it("does not add unrelated roles", () => {
    const q = expandQuery("data analyst")!;
    expect(q.phrases).toContain("business analyst");
    expect(q.phrases).not.toContain("frontend");
  });
});

describe("expandForSimilarity", () => {
  it("combines title related roles with every skill", () => {
    const q = expandForSimilarity("React Native Intern", ["React Native", "JavaScript", "Git"]);
    expect(q.phrases).toEqual(
      expect.arrayContaining([
        "react native intern",
        "react native",
        "javascript",
        "git",
        "internship",
      ]),
    );
    expect(q.tokens).toEqual([]);
  });

  it("de-duplicates and caps the terms", () => {
    const skills = Array.from({ length: 40 }, (_, i) => `skill ${i}`);
    const q = expandForSimilarity("Data Analyst", [...skills, "SQL", "sql"]);
    expect(new Set(q.phrases).size).toBe(q.phrases.length);
    expect(q.phrases.length).toBeLessThanOrEqual(MAX_PHRASES);
  });
});
