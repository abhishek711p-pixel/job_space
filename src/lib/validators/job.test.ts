import { describe, expect, it } from "vitest";
import { createJobSchema, jobQuerySchema, updateJobSchema } from "@/lib/validators/job";

const validJob = {
  title: "Frontend Engineer",
  summary: "Own reusable UI for a small product team.",
  company: { name: "Northstar Labs" },
  categorySlug: "tech",
  city: "Bengaluru",
  workMode: "HYBRID",
  type: "FULL_TIME",
  salaryMin: 800000,
  salaryMax: 1000000,
};

describe("createJobSchema", () => {
  it("accepts a valid job", () => {
    expect(createJobSchema.safeParse(validJob).success).toBe(true);
  });

  it("rejects salary given in LPA instead of rupees", () => {
    const result = createJobSchema.safeParse({ ...validJob, salaryMin: 8, salaryMax: 10 });
    expect(result.success).toBe(false);
  });

  it("rejects a max salary lower than the min", () => {
    const result = createJobSchema.safeParse({ ...validJob, salaryMin: 900000, salaryMax: 800000 });
    expect(result.success).toBe(false);
  });

  it("requires an external link for external applications", () => {
    const result = createJobSchema.safeParse({ ...validJob, applicationMode: "EXTERNAL" });
    expect(result.success).toBe(false);
  });

  it("rejects zero openings", () => {
    expect(createJobSchema.safeParse({ ...validJob, openings: 0 }).success).toBe(false);
    expect(createJobSchema.safeParse({ ...validJob, openings: 5 }).success).toBe(true);
  });

  it("rejects an unknown work mode", () => {
    const result = createJobSchema.safeParse({ ...validJob, workMode: "MOON" });
    expect(result.success).toBe(false);
  });
});

describe("updateJobSchema", () => {
  it("allows a partial update", () => {
    expect(updateJobSchema.safeParse({ status: "CLOSED" }).success).toBe(true);
  });

  it("allows clearing a salary with null", () => {
    const result = updateJobSchema.safeParse({ salaryMin: null, salaryMax: null });
    expect(result.success).toBe(true);
  });
});

describe("jobQuerySchema", () => {
  it("applies page and limit defaults", () => {
    const result = jobQuerySchema.parse({});
    expect(result.page).toBe(1);
    expect(result.limit).toBe(10);
    expect(result.sort).toBeUndefined();
  });

  it("caps how deep page numbers go", () => {
    expect(jobQuerySchema.safeParse({ page: "101" }).success).toBe(false);
  });

  it("rejects a tampered cursor", () => {
    expect(jobQuerySchema.safeParse({ cursor: "abc" }).success).toBe(false);
  });

  it("caps the page size", () => {
    expect(jobQuerySchema.safeParse({ limit: "500" }).success).toBe(false);
  });
});
