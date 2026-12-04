import { describe, expect, it } from "vitest";
import { createJobSchema, jobQuerySchema, updateJobSchema } from "@/lib/validators/job";
import { formatJoiningWorkingDays, parseJoiningWorkingDays } from "@/lib/admin/job-form";

const validJob = {
  title: "Frontend Engineer",
  summary: "Own reusable UI for a small product team.",
  company: { name: "Northstar Labs" },
  categorySlug: "tech",
  city: "Bengaluru",
  workMode: "HYBRID",
  type: "FULL_TIME",
};

describe("createJobSchema", () => {
  it("accepts a valid job without salary (salary optional)", () => {
    const result = createJobSchema.safeParse(validJob);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.audience).toBe("PUBLIC");
  });

  it("accepts an internship without stipend", () => {
    const result = createJobSchema.safeParse({ ...validJob, type: "INTERNSHIP" });
    expect(result.success).toBe(true);
  });

  it("accepts salary when max >= min or only one bound is set", () => {
    expect(
      createJobSchema.safeParse({ ...validJob, salaryMin: 800000, salaryMax: 1000000 }).success,
    ).toBe(true);
    expect(
      createJobSchema.safeParse({ ...validJob, salaryMin: 800000, salaryMax: 800000 }).success,
    ).toBe(true);
    expect(createJobSchema.safeParse({ ...validJob, salaryMin: 800000 }).success).toBe(true);
    expect(createJobSchema.safeParse({ ...validJob, salaryMax: 1000000 }).success).toBe(true);
  });

  it("rejects salary given in LPA instead of rupees", () => {
    const result = createJobSchema.safeParse({ ...validJob, salaryMin: 8, salaryMax: 10 });
    expect(result.success).toBe(false);
  });

  it("rejects a max salary or stipend lower than the min", () => {
    expect(
      createJobSchema.safeParse({ ...validJob, salaryMin: 900000, salaryMax: 800000 }).success,
    ).toBe(false);
    expect(
      createJobSchema.safeParse({
        ...validJob,
        type: "INTERNSHIP",
        stipendMin: 25000,
        stipendMax: 15000,
      }).success,
    ).toBe(false);
  });

  it("does not require company stage", () => {
    const result = createJobSchema.safeParse({
      ...validJob,
      company: { name: "Northstar Labs" },
    });
    expect(result.success).toBe(true);
  });

  it("forces audience to PUBLIC", () => {
    const omitted = createJobSchema.parse(validJob);
    const internal = createJobSchema.parse({ ...validJob, audience: "INTERNAL" });
    expect(omitted.audience).toBe("PUBLIC");
    expect(internal.audience).toBe("PUBLIC");
  });

  it("accepts optional packageText and status", () => {
    const result = createJobSchema.safeParse({
      ...validJob,
      packageText: "4–7 LPA",
      status: "CLOSED",
    });
    expect(result.success).toBe(true);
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

describe("joining working days parsing", () => {
  it("formats numeric working days into a display string", () => {
    expect(formatJoiningWorkingDays("15")).toBe("15 working days");
    expect(formatJoiningWorkingDays("1")).toBe("1 working day");
    expect(formatJoiningWorkingDays("  ")).toBeNull();
  });

  it("parses the leading number and falls back gracefully on legacy free text", () => {
    expect(parseJoiningWorkingDays("15 working days")).toBe("15");
    expect(parseJoiningWorkingDays("30 days")).toBe("30");
    expect(parseJoiningWorkingDays("Within 30 days")).toBe("");
    expect(parseJoiningWorkingDays(null)).toBe("");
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

  it("forces audience to PUBLIC on updates too", () => {
    const result = updateJobSchema.parse({ audience: "INTERNAL" });
    expect(result.audience).toBe("PUBLIC");
  });

  it("accepts valid roundMode values and rejects unknown ones", () => {
    expect(updateJobSchema.safeParse({ roundMode: "ONLINE" }).success).toBe(true);
    expect(updateJobSchema.safeParse({ roundMode: "CENTRE" }).success).toBe(true);
    expect(updateJobSchema.safeParse({ roundMode: "BOTH" }).success).toBe(true);
    expect(updateJobSchema.safeParse({ roundMode: "OTHER" }).success).toBe(false);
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
