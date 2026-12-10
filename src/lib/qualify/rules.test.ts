import { describe, expect, it } from "vitest";
import { buildIcs } from "@/lib/qualify/ics";
import {
  isQuickSlot,
  quickSlotAt,
  addMonths,
  bookableDays,
  formatIstShortDate,
  isBookableSlot,
  istDayKey,
  istInstant,
  levelForAttempt,
  modesForJob,
  modesForLevel,
  makeHunterId,
  makePassCode,
  overallScore,
  roundPhase,
  slotsForDay,
  trackCode,
  reattemptOpensAt,
  reattemptWait,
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
    // Level 1 and Level 2 rounds pass at 40%. Level 3 needs more than 60%.
    expect(levelForAttempt(40, 1)).toBe(1);
    expect(levelForAttempt(39, 1)).toBeNull();
    expect(levelForAttempt(40, 2)).toBe(2);
    expect(levelForAttempt(95, 2)).toBe(2);
    expect(levelForAttempt(39, 2)).toBeNull();
    expect(levelForAttempt(61, 3)).toBe(3);
    expect(levelForAttempt(60, 3)).toBeNull();
    expect(modesForLevel(3)).toEqual(["CENTRE"]);
    expect(modesForLevel(2)).toEqual(["ONLINE", "CENTRE"]);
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

  it("offers today and the next 7 days", () => {
    const days = bookableDays(now);
    expect(days.length).toBe(8);
    expect(days[0]).toBe("2026-11-07");
    expect(days[1]).toBe("2026-11-08");
  });

  it("accepts a time later today that the picker shows, after the lead time", () => {
    // 11:30 IST now. 15:00 IST today is 3.5 hours away, so it is open and bookable.
    const at = istInstant("2026-11-07", "15:00");
    expect(slotsForDay("ONLINE", "2026-11-07", now).find((s) => s.time === "15:00")?.open).toBe(
      true,
    );
    expect(isBookableSlot("ONLINE", at, now, 0)).toBe(true);
    // 12:00 IST today is inside the 2 hour lead, so neither shows nor books it.
    expect(isBookableSlot("ONLINE", istInstant("2026-11-07", "12:00"), now, 0)).toBe(false);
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
    expect(isBookableSlot("ONLINE", istInstant("2026-11-07", "19:00"), now, 0)).toBe(true);
    expect(isBookableSlot("ONLINE", istInstant("2026-11-15", "12:00"), now, 0)).toBe(false);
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
    // Passports now carry the job's category.
    expect(trackCode("Tech")).toBe("TE");
    expect(trackCode("Sales and ops")).toBe("SA");
    expect(trackCode("General")).toBe("GE");
    expect(makeHunterId("Data analyst", new Date("2026-11-07T00:00:00Z"), fixed)).toBe(
      "HNT-DA-26-1000",
    );
  });
});

const empty: ProfileDraft = {
  name: "",
  email: "",
  city: "",
  targetRoles: [],
  experiences: [],
  education: [],
  skills: [],
  totalExpYears: null,
  expectedCtcLpa: null,
  currentCtcLpa: null,
  noticePeriod: null,
  workModes: [],
  portfolioUrl: "",
  githubUrl: "",
  linkedinUrl: "",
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
    expect(profileStrength(full, true).items).toHaveLength(6);
    expect(profileStrength(full, false).done).toBe(5);
    expect(profileStrength({ ...full, expectedCtcLpa: null }, true).done).toBe(5);
  });

  it("says what's missing to save", () => {
    const draft = { ...empty, name: "Aarav", email: "a@b.co", city: "Pune", skills: ["React"] };
    // Expected CTC and notice period are asked with the first resume, on every profile.
    expect(missingSentence(missingToSave(draft, true))).toBe(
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

describe("formatIstShortDate", () => {
  const now = new Date("2026-12-04T06:00:00Z");
  it("shows day and month in India time", () => {
    expect(formatIstShortDate(new Date("2026-10-16T10:00:00Z"), now)).toBe("16 Oct");
    // 20:00 UTC on 15 Oct is already 16 Oct in India.
    expect(formatIstShortDate(new Date("2026-10-15T20:00:00Z"), now)).toBe("16 Oct");
  });
  it("adds the year for an earlier year", () => {
    expect(formatIstShortDate(new Date("2025-10-16T10:00:00Z"), now)).toBe("16 Oct 2025");
  });
});

describe("modesForJob", () => {
  it("uses the job poster's roundMode choice regardless of level", () => {
    expect(modesForJob("ONLINE")).toEqual(["ONLINE"]);
    expect(modesForJob("CENTRE")).toEqual(["CENTRE"]);
    expect(modesForJob("BOTH", true)).toEqual(["ONLINE", "CENTRE"]);
    expect(modesForJob("BOTH", false)).toEqual(["ONLINE"]);
  });
});

describe("calendar invitation to the account email", () => {
  const base = {
    uid: "b1@jobspace.pwskills",
    start: new Date("2026-12-10T04:30:00Z"),
    minutes: 90,
    title: "PW Qualification round",
    location: "PW centre, Bengaluru",
    description: "Booking pass: QR-1234",
    now: new Date("2026-12-07T00:00:00Z"),
  };
  it("is an accepted invitation addressed to that email", () => {
    // Unfold the 75-character line breaks the format requires.
    const ics = buildIcs({
      ...base,
      invite: { method: "REQUEST", organizer: "hello@jobspace.in", attendee: "asha@gmail.com" },
    }).replace(/\r\n /g, "");
    expect(ics).toContain("METHOD:REQUEST");
    expect(ics).toContain("ORGANIZER;CN=Job Space by PW Skills:mailto:hello@jobspace.in");
    expect(ics).toContain("PARTSTAT=ACCEPTED;RSVP=FALSE:mailto:asha@gmail.com");
    expect(ics).toContain("STATUS:CONFIRMED");
  });
  it("cancels the same event", () => {
    const ics = buildIcs({
      ...base,
      invite: { method: "CANCEL", organizer: "hello@jobspace.in", attendee: "asha@gmail.com" },
    });
    expect(ics).toContain("METHOD:CANCEL");
    expect(ics).toContain("UID:b1@jobspace.pwskills");
    expect(ics).toContain("STATUS:CANCELLED");
    expect(ics).toContain("SEQUENCE:1");
  });
  it("stays a plain file without an invitation", () => {
    expect(buildIcs(base)).toContain("METHOD:PUBLISH");
    expect(buildIcs(base)).not.toContain("ORGANIZER");
  });
});

describe("reattemptOpensAt", () => {
  it("counts the result day as day 1 and opens at IST midnight after day 7", () => {
    // Result declared 1 Dec 2026, 6:30 PM IST.
    const result = new Date("2026-12-01T13:00:00Z");
    const opens = reattemptOpensAt(result, 7);
    expect(opens.toISOString()).toBe("2026-12-07T18:30:00.000Z"); // 8 Dec, 00:00 IST
  });

  it("uses the IST day even late at night", () => {
    // 1 Dec 2026, 11:50 PM IST is still 1 Dec in India.
    const result = new Date("2026-12-01T18:20:00Z");
    expect(reattemptOpensAt(result, 7).toISOString()).toBe("2026-12-07T18:30:00.000Z");
  });

  it("opens straight away with 0 days", () => {
    const result = new Date("2026-12-01T13:00:00Z");
    expect(reattemptOpensAt(result, 0).getTime()).toBeLessThanOrEqual(result.getTime());
  });

  it("describes the wait", () => {
    expect(reattemptWait(7)).toBe("after 7 days, counted from the day your result is out");
    expect(reattemptWait(1)).toBe("after 1 day, counted from the day your result is out");
    expect(reattemptWait(0)).toBe("as soon as your result is out");
  });
});
