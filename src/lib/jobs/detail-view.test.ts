import { describe, expect, it } from "vitest";
import {
  benefitIcon,
  buildJobDetailView,
  parseBenefits,
  type JobDetailSource,
} from "@/lib/jobs/detail-view";

const base: JobDetailSource = {
  title: "React Native Intern",
  summary: "Build and ship features in our learning app.",
  description: null,
  city: "Delhi",
  workMode: "HYBRID",
  type: "INTERNSHIP",
  fresher: true,
  expMin: 0,
  expMax: 0,
  salaryMin: 240000,
  salaryMax: 300000,
  stipendMin: 20000,
  stipendMax: 25000,
  fixedPayMin: 220000,
  fixedPayMax: 270000,
  variablePay: "Up to 10%",
  joiningTimeline: "Within 30 days",
  officeDaysPerWeek: 3,
  level: 1,
  openings: 2,
  applicantsCount: 118,
  skills: ["React Native", "JavaScript"],
  teamDescription: null,
  reportsTo: null,
  responsibilities: [],
  mustHaves: [],
  goodToHaves: [],
  tools: [],
  education: null,
  benefits: [{ title: "Free courses", detail: "All Brightpath programmes" }],
  workDetails: null,
  qualificationChecks: [],
  hiringProcess: [],
  roleDetails: null,
  postedByName: null,
  postedByRole: null,
  replyTimeDays: 3,
  company: {
    name: "Brightpath Learning",
    description: null,
    foundedYear: 2014,
    teamSize: "500–1000",
    stage: null,
    website: "https://brightpath.in",
  },
};

describe("buildJobDetailView", () => {
  const view = buildJobDetailView(base, 0);

  it("builds the header line without duplicating facts", () => {
    expect(view.headerMeta).toEqual(["Posted today"]);
    expect(view.chips).toEqual(["Internship"]);
  });

  it("fills the facts grid", () => {
    const byLabel = Object.fromEntries(view.facts.map((f) => [f.label, f]));
    expect(byLabel.CTC.value).toBe("₹2.4–3 LPA");
    expect(byLabel.CTC.note).toBe("Fixed ₹2.2–2.7 LPA");
    expect(byLabel.Experience.note).toBeUndefined();
    expect(byLabel.Location.note).toBe("Hybrid 3 days a week");
    expect(byLabel["Passport level"].note).toBe("Online or PW centre 60 min");
  });

  it("derives must-haves from skills when the admin left them empty", () => {
    expect(view.mustHaves).toEqual([
      "React Native in real work or projects",
      "JavaScript in real work or projects",
    ]);
  });

  it("prefers admin written must-haves", () => {
    expect(buildJobDetailView({ ...base, mustHaves: ["Shipped one app"] }, 0).mustHaves).toEqual([
      "Shipped one app",
    ]);
  });

  it("derives the team line and defaults the manager", () => {
    expect(view.team).toBe("You join the React Native Intern team at Brightpath Learning.");
    expect(view.reportsTo).toBe("Hiring manager");
  });

  it("only lists company facts that exist", () => {
    expect(view.companyFacts.map((f) => f.label)).toEqual(["Founded", "Team size", "Website"]);
    expect(view.companyFacts.at(-1)?.value).toBe("brightpath.in");
  });

  it("uses the PW centre round for level 3", () => {
    const l3 = buildJobDetailView({ ...base, level: 3 }, 2);
    expect(l3.path[2].detail).toBe("90 min at a PW centre");
    expect(l3.headerMeta[0]).toBe("Posted 2d ago");
  });

  it("hides the reply time when unknown", () => {
    expect(buildJobDetailView({ ...base, replyTimeDays: null }, 0).postedBy.reply).toBeNull();
  });

  it("includes packageText and joiningTimeline only when present and handles missing pay", () => {
    const noPay = buildJobDetailView(
      {
        ...base,
        type: "FULL_TIME",
        salaryMin: null,
        salaryMax: null,
        stipendMin: null,
        stipendMax: null,
        fixedPayMin: null,
        fixedPayMax: null,
        packageText: "4–7 LPA",
        joiningTimeline: "15 working days",
      },
      0,
    );
    expect(noPay.packageText).toBe("4–7 LPA");
    expect(noPay.joiningTimeline).toBe("15 working days");
    expect(noPay.pay.total).toBeNull();
    expect(noPay.facts[0].value).toBe("4–7 LPA");
    expect(view.packageText).toBeNull();
  });
});

describe("benefits", () => {
  it("ignores malformed JSON", () => {
    expect(parseBenefits("nope")).toEqual([]);
    expect(parseBenefits([{ title: "" }, { title: "Leave", detail: "As per policy" }, 5])).toEqual([
      { title: "Leave", detail: "As per policy" },
    ]);
  });

  it("picks an icon from the title", () => {
    expect(benefitIcon("Health insurance")).toBe("shield");
    expect(benefitIcon("PPO chance")).toBe("briefcase");
    expect(benefitIcon("Team lunches")).toBe("gift");
  });
});

it("adds listing facts to a short overview without inventing hours or duties", () => {
  const view = buildJobDetailView({ ...base, summary: "Mobile development" }, 0);
  expect(view.about).toContain("Brightpath Learning");
  expect(view.about).toContain("Delhi");
  expect(view.about).toContain("Mobile development");
  expect(view.about).not.toContain("hours");
});
