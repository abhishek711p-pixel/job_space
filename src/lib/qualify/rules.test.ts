import { describe, expect, it } from "vitest";
import { buildIcs } from "@/lib/qualify/ics";
import {
  isQuickSlot,
  quickSlotAt,
  addMonths,
  bookableDays,
  isBookableSlot,
  istDayKey,
  istInstant,
  levelForScore,
  makeHunterId,
  makePassCode,
  overallScore,
  roundPhase,
  slotsForDay,
  trackCode,
} from "@/lib/qualify/rules";
import {
  addSkill,
  missingSentence,
  missingToSave,
  profileStrength,
  skillFit,
} from "@/lib/profile/strength";
import type { ProfileDraft } from "@/lib/validators/profile";

describe("levels", () => {
  it("caps online rounds at Level 2", () => {
    expect(levelForScore(84, "ONLINE")).toBe(2);
    expect(levelForScore(84, "CENTRE")).toBe(3);
    expect(levelForScore(55, "ONLINE")).toBe(2);
    expect(levelForScore(45, "CENTRE")).toBe(1);
    expect(levelForScore(39, "CENTRE")).toBeNull();
  });

  it("averages area scores", () => {
    expect(overallScore([84, 82, 83, 85])).toBe(84);
    expect(overallScore([])).toBe(0);
  });
});

describe("dates", () => {
  it("adds months without spilling into the next month", () => {
    expect(addMonths(new Date("2026-11-30T10:00:00Z"), 3).toISOString()).toBe(
      "2027-02-28T10:00:00.000Z",
    );
    expect(addMonths(new Date("2026-08-15T00:00:00Z"), 3).toISOString()).toBe(
      "2026-11-15T00:00:00.000Z",
    );
  });

  it("works in India time", () => {
    expect(istDayKey(new Date("2026-11-07T20:00:00Z"))).toBe("2026-11-08");
    expect(istInstant("2026-11-09", "10:00").toISOString()).toBe("2026-11-09T04:30:00.000Z");
  });
});

describe("slots", () => {
  const now = new Date("2026-11-07T06:00:00Z");

  it("offers the next 7 days, from tomorrow", () => {
    const days = bookableDays(now);
    expect(days.length).toBe(7);
    expect(days[0]).toBe("2026-11-08");
  });

  it("closes centres on Sunday and full slots", () => {
    expect(slotsForDay("CENTRE", "2026-11-08", now).every((s) => s.reason === "closed")).toBe(true);
    const monday10 = istInstant("2026-11-09", "10:00").toISOString();
    const slots = slotsForDay("CENTRE", "2026-11-09", now, { [monday10]: 30 });
    expect(slots[0]?.reason).toBe("full");
    expect(slots[1]?.open).toBe(true);
  });

  it("closes slots that start too soon", () => {
    const late = new Date("2026-11-08T03:00:00Z");
    expect(slotsForDay("ONLINE", "2026-11-08", late)[0]?.reason).toBe("soon");
  });

  it("checks a submitted slot", () => {
    expect(isBookableSlot("ONLINE", istInstant("2026-11-08", "12:00"), now, 0)).toBe(true);
    expect(isBookableSlot("ONLINE", istInstant("2026-11-08", "12:30"), now, 0)).toBe(false);
    expect(isBookableSlot("ONLINE", istInstant("2026-11-07", "19:00"), now, 0)).toBe(false);
    expect(isBookableSlot("CENTRE", istInstant("2026-11-08", "10:00"), now, 0)).toBe(false);
  });

  it("knows when the link works", () => {
    const at = istInstant("2026-11-09", "10:00");
    expect(roundPhase(at, 60, new Date(at.getTime() - 11 * 60_000))).toBe("upcoming");
    expect(roundPhase(at, 60, new Date(at.getTime() - 5 * 60_000))).toBe("open");
    expect(roundPhase(at, 60, new Date(at.getTime() + 61 * 60_000))).toBe("ended");
  });
});

describe("codes", () => {
  const fixed = () => 0;
  it("makes readable codes", () => {
    expect(makePassCode(fixed)).toBe("QR-2222-2222");
    expect(trackCode("Frontend engineering")).toBe("FE");
    expect(trackCode("Sales")).toBe("SA");
    expect(trackCode("")).toBe("GN");
    expect(makeHunterId("Data analyst", new Date("2026-11-07T00:00:00Z"), fixed)).toBe(
      "HNT-DA-26-1000",
    );
  });
});

const empty: ProfileDraft = {
  name: "",
  email: "",
  city: "",
  experiences: [],
  education: [],
  skills: [],
  totalExpYears: null,
  expectedCtcLpa: null,
  currentCtcLpa: null,
  noticePeriod: null,
  workModes: [],
  portfolioUrl: "",
};

describe("profile strength", () => {
  it("counts the parts", () => {
    expect(profileStrength(empty, false).percent).toBe(0);
    const full: ProfileDraft = {
      ...empty,
      name: "Aarav Shah",
      email: "a@b.co",
      city: "Pune",
      totalExpYears: 0,
      education: [
        { degree: "B.Tech", institution: "VIT", startYear: 2019, endYear: 2023, grade: "" },
      ],
      skills: ["React", "CSS", "HTML"],
      expectedCtcLpa: 6,
      noticePeriod: "IMMEDIATE",
      workModes: ["REMOTE"],
    };
    expect(profileStrength(full, true).percent).toBe(100);
    expect(profileStrength(full, false).done).toBe(4);
    expect(profileStrength(full, true, true).items).toHaveLength(6);
    expect(profileStrength({ ...full, expectedCtcLpa: null }, true, true).done).toBe(5);
  });

  it("says what's missing to save", () => {
    const draft = { ...empty, name: "Aarav", email: "a@b.co", city: "Pune", skills: ["React"] };
    expect(missingSentence(missingToSave(draft, true))).toBe(
      "Add experience (a role, or tick Fresher) to save",
    );
    expect(missingSentence(missingToSave(draft, true, true))).toBe(
      "Add experience (a role, or tick Fresher), expected CTC and notice period to save",
    );
    const fresher = {
      ...draft,
      totalExpYears: 0,
      expectedCtcLpa: 4,
      noticePeriod: "IMMEDIATE" as const,
    };
    expect(missingToSave(fresher, true)).toEqual([]);
    expect(missingSentence(missingToSave(fresher, false))).toBe("Add your resume to save");
    expect(missingSentence([])).toBe("");
  });

  it("matches job skills by their usual names", () => {
    const fit = skillFit(["React", "TypeScript", "Accessibility", "Jest"], ["reactjs", "TS"]);
    expect(fit.matched).toEqual(["React", "TypeScript"]);
    expect(fit.total).toBe(4);
    expect(addSkill(["React"], "reactjs")).toEqual(["React"]);
    expect(addSkill(["React"], "jest")).toEqual(["React", "Jest"]);
  });
});

describe("calendar file", () => {
  it("writes one event in UTC with escaped text", () => {
    const ics = buildIcs({
      uid: "b1@test",
      start: new Date("2026-11-09T04:30:00Z"),
      minutes: 60,
      title: "PW Qualification round",
      location: "Sector 62, Noida",
      description: "Line one\nLine two",
      now: new Date("2026-11-07T00:00:00Z"),
    });
    expect(ics.includes("DTSTART:20261109T043000Z")).toBe(true);
    expect(ics.includes("DTEND:20261109T053000Z")).toBe(true);
    expect(ics.includes("LOCATION:Sector 62\\, Noida")).toBe(true);
    expect(ics.includes("DESCRIPTION:Line one\\nLine two")).toBe(true);
  });
});

describe("quick test slot", () => {
  it("lands on the next 5 minute mark at least N minutes away", () => {
    const now = new Date("2026-11-23T17:52:30Z");
    expect(quickSlotAt(now, 10).toISOString()).toBe("2026-11-23T18:05:00.000Z");
  });
  it("accepts 5 minute marks near now, so a slow form never loses its slot", () => {
    const now = new Date("2026-11-23T17:52:30Z");
    expect(isQuickSlot(new Date("2026-11-23T18:05:00Z"), now, 10)).toBe(true);
    expect(isQuickSlot(new Date("2026-11-23T18:06:00Z"), now, 10)).toBe(false);
    expect(isQuickSlot(new Date("2026-11-23T17:50:00Z"), now, 10)).toBe(true);
    expect(isQuickSlot(new Date("2026-11-23T19:00:00Z"), now, 10)).toBe(true);
    expect(isQuickSlot(new Date("2026-11-23T17:00:00Z"), now, 10)).toBe(false);
    expect(isQuickSlot(new Date("2026-11-23T20:00:00Z"), now, 10)).toBe(false);
  });
});
