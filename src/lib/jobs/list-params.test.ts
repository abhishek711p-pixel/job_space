import { describe, expect, it } from "vitest";
import {
  applyChanges,
  countLabel,
  filtersQuery,
  hasAnyFilter,
  jobsHref,
  pickFilters,
  sheetFilterCount,
} from "@/lib/jobs/list-params";

describe("pickFilters", () => {
  it("keeps known, non empty keys and drops the rest", () => {
    expect(
      pickFilters({
        search: " react ",
        type: "",
        utm_source: "x",
        cursor: "abc",
        workMode: ["REMOTE", "HYBRID"],
      }),
    ).toEqual({ search: "react", workMode: "REMOTE" });
  });
});

describe("jobsHref", () => {
  it("builds a stable URL in a fixed key order", () => {
    expect(jobsHref({ workMode: "REMOTE" }, { search: "react" })).toBe(
      "/jobs?search=react&workMode=REMOTE",
    );
  });

  it("removes a filter set to null and returns bare /jobs when empty", () => {
    expect(jobsHref({ workMode: "REMOTE" }, { workMode: null })).toBe("/jobs");
  });

  it("drops relevance sort when the search is cleared", () => {
    expect(applyChanges({ search: "sql", sort: "relevance" }, { search: null })).toEqual({});
  });
});

describe("helpers", () => {
  it("counts only filter sheet filters for the badge", () => {
    expect(
      sheetFilterCount({ search: "a", location: "Pune", type: "INTERNSHIP", minSalary: "800000" }),
    ).toBe(2);
  });

  it("knows when any filter is on", () => {
    expect(hasAnyFilter({ sort: "oldest" })).toBe(false);
    expect(hasAnyFilter({ category: "tech" })).toBe(true);
  });

  it("labels counts", () => {
    expect(countLabel(1, false)).toBe("1 job");
    expect(countLabel(12, false)).toBe("12 jobs");
    expect(countLabel(10000, true)).toBe("10,000+ jobs");
  });

  it("makes the same key for the same filters", () => {
    expect(filtersQuery({ type: "INTERNSHIP", search: "x" })).toBe(
      filtersQuery({ search: "x", type: "INTERNSHIP" }),
    );
  });
});
