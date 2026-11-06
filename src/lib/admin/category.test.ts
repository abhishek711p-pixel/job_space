import { describe, expect, it } from "vitest";
import { checkCategoryName, findCategoryByName, slugifyCategory } from "@/lib/admin/category";

const categories = [
  { slug: "tech", name: "Tech" },
  { slug: "sales-ops", name: "Sales and ops" },
];

describe("slugifyCategory", () => {
  it("makes clean URL slugs", () => {
    expect(slugifyCategory("Sales & Marketing")).toBe("sales-and-marketing");
    expect(slugifyCategory("  Data / AI  ")).toBe("data-ai");
    expect(slugifyCategory("Café ops")).toBe("cafe-ops");
  });
});

describe("checkCategoryName", () => {
  it("accepts sensible names and tidies spaces", () => {
    expect(checkCategoryName("  Product   design ")).toEqual({
      ok: true,
      name: "Product design",
      slug: "product-design",
    });
  });

  it("rejects too short, too long and symbol only names", () => {
    expect(checkCategoryName("a").ok).toBe(false);
    expect(checkCategoryName("x".repeat(41)).ok).toBe(false);
    expect(checkCategoryName("!!!").ok).toBe(false);
  });
});

describe("findCategoryByName", () => {
  it("matches regardless of case and spacing", () => {
    expect(findCategoryByName(categories, " tech ")?.slug).toBe("tech");
    expect(findCategoryByName(categories, "SALES AND OPS")?.slug).toBe("sales-ops");
    expect(findCategoryByName(categories, "Marketing")).toBe(undefined);
    expect(findCategoryByName(categories, "")).toBe(undefined);
  });
});
