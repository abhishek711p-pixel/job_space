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

  it("reads one list item per line", () => {
    const input = formDataToJobInput(
      form({ ...base, responsibilities: "Build screens\n\n  Fix bugs  \nWrite tests" }),
    );
    expect(input.responsibilities).toEqual(["Build screens", "Fix bugs", "Write tests"]);
  });

  it("reads benefits as title | detail", () => {
    const input = formDataToJobInput(
      form({ ...base, benefits: "Health insurance | For full-time staff\nFree courses" }),
    );
    expect(input.benefits).toEqual([
      { title: "Health insurance", detail: "For full-time staff" },
      { title: "Free courses" },
    ]);
    expect(formDataToJobInput(form(base)).benefits).toBeNull();
  });

  it("reads checkboxes", () => {
    const input = formDataToJobInput(form({ ...base, fresher: "on", verified: "on" }));
    expect(input.fresher).toBe(true);
    expect(input.company.verified).toBe(true);
  });

  it("produces input the create schema accepts even without pay or stage", () => {
    const input = formDataToJobInput(form({ ...base, industry: "Tech" }));
    expect(createJobSchema.safeParse(input).success).toBe(true);
    expect(input.audience).toBe("PUBLIC");
    expect("stage" in input.company).toBe(false);
  });

  it("formats joining working days and forces audience to PUBLIC", () => {
    const input = formDataToJobInput(
      form({ ...base, joiningTimeline: "15", audience: "INTERNAL", packageText: "6 LPA" }),
    );
    expect(input.joiningTimeline).toBe("15 working days");
    expect(input.audience).toBe("PUBLIC");
    expect(input.packageText).toBe("6 LPA");
  });

  it("maps roundMode and clears centres when roundMode is ONLINE", () => {
    const fd = form({ ...base, roundMode: "ONLINE", centresField: "1" });
    fd.append("centreIds", "c1");
    const onlineInput = formDataToJobInput(fd);
    expect(onlineInput.roundMode).toBe("ONLINE");
    expect(onlineInput.centreIds).toEqual([]);

    const centreFd = form({ ...base, roundMode: "CENTRE", centresField: "1" });
    centreFd.append("centreIds", "c1");
    const centreInput = formDataToJobInput(centreFd);
    expect(centreInput.roundMode).toBe("CENTRE");
    expect(centreInput.centreIds).toEqual(["c1"]);
  });

  it("omits Hiring section fields when absent from the form so edits preserve them", () => {
    const input = formDataToJobInput(form(base));
    expect("postedByName" in input).toBe(false);
    expect("workDetails" in input).toBe(false);
    expect("qualificationChecks" in input).toBe(false);
  });
});

describe("jobToFormValues", () => {
  it("shows stored rupees back as LPA", () => {
    const values = jobToFormValues({
      title: "Data Analyst",
      summary: "Turn finance data into weekly dashboards.",
      description: null,
      company: {
        name: "Ledgerly",
        logoColor: "#2F6F73",
        logoUrl: null,
        verified: true,
        rating: 4.1,
        description: null,
        foundedYear: 2019,
        teamSize: null,
        stage: null,
        website: null,
      },
      category: { slug: "tech", name: "Tech" },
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
      ppoCtcMin: null,
      ppoCtcMax: null,
      openings: 12,
      skills: ["SQL", "Excel"],
      audience: "PUBLIC",
      roundMode: "CENTRE",
      applicationMode: "IN_PORTAL",
      externalUrl: null,
      deadline: new Date("2026-12-31T00:00:00Z"),
      status: "PUBLISHED",
      fixedPayMin: 350000,
      fixedPayMax: null,
      variablePay: null,
      packageText: "4–5.5 LPA",
      joiningTimeline: "15 working days",
      officeDaysPerWeek: null,
      teamDescription: null,
      reportsTo: null,
      responsibilities: ["Build dashboards", "Talk to ops"],
      mustHaves: [],
      goodToHaves: [],
      tools: [],
      education: null,
      benefits: [{ title: "Leave", detail: "As per policy" }],
      workDetails: null,
      qualificationChecks: [],
      hiringProcess: [],
      roleDetails: null,
      postedByName: null,
      postedByRole: null,
      replyTimeDays: null,
    });
    expect(values.salaryMinLpa).toBe("4");
    expect(values.salaryMaxLpa).toBe("5.5");
    expect(values.skills).toBe("SQL, Excel");
    expect(values.deadline).toBe("2026-12-31");
    expect(values.verified).toBe("on");
    expect(values.openings).toBe("12");
    expect(values.fixedPayMinLpa).toBe("3.5");
    expect(values.responsibilities).toBe("Build dashboards\nTalk to ops");
    expect(values.benefits).toBe("Leave | As per policy");
    expect(values.foundedYear).toBe("2019");
    expect(values.industry).toBe("Tech");
    expect(values.packageText).toBe("4–5.5 LPA");
    expect(values.joiningTimeline).toBe("15");
    expect(values.roundMode).toBe("CENTRE");
  });
});
