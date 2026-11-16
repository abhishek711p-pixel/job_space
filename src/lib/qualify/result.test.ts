import { describe, expect, it } from "vitest";
import { joinLabels, resultKind, weakAreas } from "@/lib/qualify/result";

describe("resultKind", () => {
  it("reads the booking", () => {
    expect(resultKind("BOOKED", null)).toBe("pending");
    expect(resultKind("CANCELLED", null)).toBe("cancelled");
    expect(resultKind("ABSENT", null)).toBe("absent");
    expect(resultKind("RESULT_DECLARED", 2)).toBe("cleared");
    expect(resultKind("RESULT_DECLARED", null)).toBe("not_cleared");
  });
});

describe("weakAreas", () => {
  const areas = [
    { label: "Aptitude", score: 30 },
    { label: "Role skills", score: 60 },
    { label: "Problem solving", score: 20 },
    { label: "Communication", score: 35 },
  ];
  it("lists areas under the mark, weakest first", () => {
    expect(weakAreas(areas, 40)).toEqual(["Problem solving", "Aptitude"]);
    expect(weakAreas(areas, 40, 3)).toEqual(["Problem solving", "Aptitude", "Communication"]);
  });
  it("is empty when every area is over the mark", () => {
    expect(weakAreas(areas, 10)).toEqual([]);
    expect(weakAreas([], 40)).toEqual([]);
  });
});

describe("joinLabels", () => {
  it("joins like a sentence", () => {
    expect(joinLabels([])).toBe("");
    expect(joinLabels(["A"])).toBe("A");
    expect(joinLabels(["A", "B"])).toBe("A and B");
    expect(joinLabels(["A", "B", "C"])).toBe("A, B and C");
  });
});
