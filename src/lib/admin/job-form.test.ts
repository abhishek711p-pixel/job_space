import { describe, expect, it } from "vitest";
import { formDataToJobInput, jobToFormValues } from "@/lib/admin/job-form";
import { createJobSchema } from "@/lib/validators/job";

function form(values: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(values)) fd.set(k, v);
  return fd;
}

const base = {
  title: "Data Analyst",
  summary: "Turn finance data into weekly dashboards.",
  companyName: "Ledgerly",
  categorySlug: "tech",
  city: "Noida",
  workMode: "ON_SITE",
  type: "FULL_TIME",
};

describe("formDataToJobInput", () => {
  it("converts LPA from the form to annual rupees", () => {
    const input = formDataToJobInput(form({ ...base, salaryMinLpa: "4.5", salaryMaxLpa: "6" }));
    expect(input.salaryMin).toBe(450000);
    expect(input.salaryMax).toBe(600000);
  });

  it("splits and trims skills", () => {
    const input = formDataToJobInput(form({ ...base, skills: " SQL, Excel ,, Power BI " }));
    expect(input.skills).toEqual(["SQL", "Excel", "Power BI"]);
  });

  it("turns blank optional fields into null so edits can clear them", () => {
    const input = formDataToJobInput(form({ ...base, salaryMinLpa: "", externalUrl: "" }));
    expect(input.salaryMin).toBeNull();
    expect(input.externalUrl).toBeNull();
  });

  it("reads the number of openings", () => {
    expect(formDataToJobInput(form({ ...base, openings: "12" })).openings).toBe(12);
    expect(formDataToJobInput(form({ ...base, openings: "" })).openings).toBeNull();
  });

  it("reads checkboxes", () => {
    const input = formDataToJobInput(form({ ...base, fresher: "on", verified: "on" }));
    expect(input.fresher).toBe(true);
    expect(input.company.verified).toBe(true);
  });

  it("produces input the create schema accepts", () => {
    const input = formDataToJobInput(form({ ...base, salaryMinLpa: "4", salaryMaxLpa: "5" }));
    expect(createJobSchema.safeParse(input).success).toBe(true);
  });
});

describe("jobToFormValues", () => {
  it("shows stored rupees back as LPA", () => {
    const values = jobToFormValues({
      title: "Data Analyst",
      summary: "Turn finance data into weekly dashboards.",
      description: null,
      company: { name: "Ledgerly", logoColor: "#2F6F73", verified: true, rating: 4.1 },
      category: { slug: "tech" },
      city: "Noida",
      workMode: "ON_SITE",
      type: "FULL_TIME",
      fresher: false,
      expMin: 0,
      expMax: 2,
      salaryMin: 400000,
      salaryMax: 550000,
      stipendMin: null,
      stipendMax: null,
      level: 2,
      openings: 12,
      skills: ["SQL", "Excel"],
      audience: "PUBLIC",
      applicationMode: "IN_PORTAL",
      externalUrl: null,
      deadline: new Date("2026-12-31T00:00:00Z"),
      status: "PUBLISHED",
    });
    expect(values.salaryMinLpa).toBe("4");
    expect(values.salaryMaxLpa).toBe("5.5");
    expect(values.skills).toBe("SQL, Excel");
    expect(values.deadline).toBe("2026-12-31");
    expect(values.verified).toBe("on");
    expect(values.openings).toBe("12");
  });
});
