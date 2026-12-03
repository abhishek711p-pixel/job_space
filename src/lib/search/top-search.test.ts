import { describe, expect, it } from "vitest";
import { normalizeTopSearch, prefixTerm, weightsForQuery } from "./top-search";

describe("normalizeTopSearch", () => {
  it("lowercases and splits into plain words", () => {
    expect(normalizeTopSearch("  Full-Stack  Dev! ")).toEqual({
      query: "full stack dev",
      tokens: ["full", "stack", "dev"],
    });
  });

  it("drops characters that could break a text-search query", () => {
    expect(normalizeTopSearch('\'; drop table "Job" --')?.tokens).toEqual(["drop", "table", "job"]);
    expect(normalizeTopSearch("c++ & node.js | :*")?.tokens).toEqual(["c", "node", "js"]);
  });

  it("returns null when nothing searchable is left", () => {
    expect(normalizeTopSearch("")).toBeNull();
    expect(normalizeTopSearch("%%% !!")).toBeNull();
  });

  it("caps very long input", () => {
    const input = normalizeTopSearch("data ".repeat(200));
    expect(input?.tokens.length).toBeLessThanOrEqual(6);
  });
});

describe("weightsForQuery", () => {
  it("searches only titles for one character, adds skills for two, everything from three", () => {
    expect(weightsForQuery("d")).toBe("A");
    expect(weightsForQuery("da")).toBe("AB");
    expect(weightsForQuery("dat")).toBe("");
    expect(weightsForQuery("full stack")).toBe("");
  });
});

describe("prefixTerm", () => {
  it("builds a prefix term, optionally limited to weights", () => {
    expect(prefixTerm("da")).toBe("da:*");
    expect(prefixTerm("da", "A")).toBe("da:*A");
    expect(prefixTerm("da", "AB")).toBe("da:*AB");
  });
});
