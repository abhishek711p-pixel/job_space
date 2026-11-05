import { describe, expect, it } from "vitest";
import { expandQuery, normalize, scoreJob } from "@/lib/search/smart-search";

const job = (title: string, skills: string[] = [], companyName = "Acme", city = "Bengaluru") => ({
  title,
  skills,
  companyName,
  city,
});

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

  it("does not add unrelated roles", () => {
    const q = expandQuery("data analyst")!;
    expect(q.phrases).toContain("business analyst");
    expect(q.phrases).not.toContain("frontend");
  });
});

describe("scoreJob", () => {
  it("ranks an exact title above a related role", () => {
    const q = expandQuery("frontend engineer")!;
    const exact = scoreJob(job("Frontend Engineer", ["React"]), q);
    const related = scoreJob(job("Full Stack Developer", ["React", "Node.js"]), q);
    expect(exact).toBeGreaterThan(related);
  });

  it("ranks a related role above an unrelated one", () => {
    const q = expandQuery("react developer")!;
    const related = scoreJob(job("Frontend Engineer", ["React", "TypeScript"]), q);
    const unrelated = scoreJob(job("Store Operations Executive", ["Inventory"]), q);
    expect(related).toBeGreaterThan(unrelated);
  });

  it("gives credit for matching skills", () => {
    const q = expandQuery("sql")!;
    expect(scoreJob(job("Data Analyst", ["SQL", "Excel"]), q)).toBeGreaterThan(0);
  });
});
