import { describe, expect, it } from "vitest";
import { isMajorCity, locationMenu } from "@/lib/jobs/locations";

describe("locationMenu", () => {
  it("lists major cities with jobs, then Other for the rest", () => {
    const menu = locationMenu(["Pune", "Lucknow", "Bengaluru", "Indore"]);
    expect(menu.map((o) => o.label)).toEqual([
      "All cities",
      "Remote",
      "Bengaluru",
      "Pune",
      "Other cities",
    ]);
  });

  it("has no Other row when every city is a major one", () => {
    expect(locationMenu(["Delhi"]).map((o) => o.value)).toEqual(["", "Remote", "Delhi"]);
  });

  it("keeps a typed city as its own row", () => {
    expect(locationMenu(["Delhi"], "Patna").map((o) => o.value)).toContain("Patna");
  });

  it("knows the major cities", () => {
    expect(isMajorCity(" bengaluru ")).toBe(true);
    expect(isMajorCity("Lucknow")).toBe(false);
  });
});
