import { describe, expect, it } from "vitest";
import { buildJobCardView, daysSince, toJobCard, type JobCardData } from "@/lib/jobs/card";

const base: JobCardData = {
  id: "j1",
  title: "Data Analyst",
  companyName: "Ledgerly",
  logoColor: "#2F6F73",
  logoUrl: null,
  verified: true,
  rating: 4,
  city: "Noida",
  workMode: "ON_SITE",
  type: "FULL_TIME",
  fresher: false,
  expMin: 0,
  expMax: 2,
  salaryMin: 400000,
  salaryMax: 500000,
  stipendMin: null,
  stipendMax: null,
  level: 2,
  applicants: 204,
  replyTimeDays: 1,
  postedDaysAgo: 1,
};

describe("buildJobCardView", () => {
  it("shows salary with the approximate monthly figure", () => {
    const view = buildJobCardView(base);
    expect(view.pay).toEqual({ primary: "₹4–5 LPA", secondary: "≈ ₹33–42k a month" });
  });

  it("shows internship stipend per month with the yearly figure", () => {
    const view = buildJobCardView({
      ...base,
      type: "INTERNSHIP",
      fresher: true,
      salaryMin: null,
      salaryMax: null,
      stipendMin: 20000,
      stipendMax: 25000,
    });
    expect(view.pay).toEqual({ primary: "₹20–25k", unit: "/mo", secondary: "₹2.4–3 LPA" });
    expect(view.meta).toBe("Noida · On-site · Fresher · Internship");
  });

  it("leaves Full-time out of the list meta line only", () => {
    expect(buildJobCardView(base, { showFullTime: false }).meta).toBe("Noida · On-site · 0–2 yrs");
    expect(buildJobCardView(base).meta).toBe("Noida · On-site · 0–2 yrs · Full-time");
  });

  it("prefers New today, then reply time", () => {
    expect(buildJobCardView({ ...base, postedDaysAgo: 0 }).signal).toEqual({
      kind: "new",
      label: "New today",
    });
    expect(buildJobCardView(base).signal).toEqual({ kind: "reply", label: "Replies within a day" });
    expect(buildJobCardView({ ...base, replyTimeDays: 3 }).signal?.label).toBe("Replies in 3 days");
    expect(buildJobCardView({ ...base, replyTimeDays: 14 }).signal).toBeNull();
  });

  it("says where to qualify for each level", () => {
    expect(buildJobCardView(base).qualifyLabel).toBe("Qualify online or at a PW centre");
    expect(buildJobCardView({ ...base, level: 3 }).qualifyLabel).toBe("Qualify at a PW centre");
    expect(buildJobCardView({ ...base, level: 9 }).levelLabel).toBe("Level 3 job");
  });

  it("handles missing pay and zero applicants", () => {
    const view = buildJobCardView({ ...base, salaryMin: null, salaryMax: null, applicants: 0 });
    expect(view.pay).toBeNull();
    expect(view.noPayLabel).toBe("Salary not disclosed");
    expect(view.applicantsLabel).toBe("Be the first to apply");
  });
});

describe("toJobCard", () => {
  it("flattens the company and counts days since publishing", () => {
    const now = Date.parse("2026-11-05T12:00:00Z");
    const card = toJobCard(
      {
        ...base,
        applicantsCount: 7,
        publishedAt: new Date("2026-11-03T12:00:00Z"),
        company: {
          name: "Ledgerly",
          logoColor: "#2F6F73",
          logoUrl: null,
          verified: true,
          rating: 4,
        },
      },
      now,
    );
    expect(card.companyName).toBe("Ledgerly");
    expect(card.applicants).toBe(7);
    expect(card.postedDaysAgo).toBe(2);
    expect(daysSince(null, now)).toBe(0);
  });
});
