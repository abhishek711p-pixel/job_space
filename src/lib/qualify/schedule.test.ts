import { describe, expect, it } from "vitest";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import { ONLINE_SCOPE, timesForSchedule, validScheduleDay } from "./schedule";
import { isBookableSlot, istInstant } from "./rules";

describe("qualification schedules", () => {
  const rules = DEFAULT_CMS_CONFIG.rules;
  const monday = "2026-12-21";
  const sunday = "2026-12-20";
  it("keeps published defaults until the location has a daily edit", () => {
    expect(timesForSchedule([], ONLINE_SCOPE, monday, rules)).toEqual(rules.onlineRound.slots);
    expect(timesForSchedule([], "centre-a", monday, rules)).toEqual(rules.centreRound.slots);
    expect(timesForSchedule([{ day: "", times: [] }], "centre-a", monday, rules)).toEqual([]);
  });
  it("adds dated times only to their date and allows explicit Sunday centre slots", () => {
    const rows = [
      { day: "", times: ["11:00"] },
      { day: sunday, times: ["10:30"] },
    ];
    expect(timesForSchedule(rows, "centre-a", sunday, rules)).toEqual(["10:30"]);
    expect(timesForSchedule(rows, "centre-a", monday, rules)).toEqual(["11:00"]);
    expect(timesForSchedule(rows, ONLINE_SCOPE, sunday, rules)).toEqual(["10:30", "11:00"]);
  });
  it("uses the edited times for server-side validation and keeps seat limits", () => {
    const slot = istInstant(monday, "11:00");
    const now = istInstant(monday, "08:00");
    expect(isBookableSlot("ONLINE", slot, now, 0, rules, ["11:00"])).toBe(true);
    expect(isBookableSlot("ONLINE", slot, now, 0, rules, ["12:00"])).toBe(false);
    expect(
      isBookableSlot("ONLINE", slot, now, rules.onlineRound.seatsPerSlot, rules, ["11:00"]),
    ).toBe(false);
  });
  it("rejects impossible dates", () => {
    expect(validScheduleDay("2026-02-29")).toBe(false);
    expect(validScheduleDay("2028-02-29")).toBe(true);
  });
});
