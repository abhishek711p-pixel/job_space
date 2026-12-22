import { describe, expect, it } from "vitest";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import { CMS_CATEGORIES, DEFAULT_CMS_SECTION, resolveCmsSection } from "@/lib/cms/registry";
import {
  formatCmsTemplate,
  levelLimitsSummary,
  passMarkText,
  sortedLevels,
} from "@/lib/cms/helpers";
import { mergeWithDefaultCms, validateCmsConfig } from "@/lib/cms/schema";
import type { CmsConfig } from "@/lib/cms/types";
import { passMarkLabel, passMarkShort } from "@/lib/constants";
import { jobLevel } from "@/lib/jobs/level";
import { buildSamplePassport } from "@/lib/passport/sample";
import { passMarksFromLevels } from "@/lib/passport/types";
import { jobEligibility } from "@/lib/qualify/eligibility";
import { levelForAttempt, modesForLevel, roundFormatFor } from "@/lib/qualify/rules";

function cloneDefault(): CmsConfig {
  return structuredClone(DEFAULT_CMS_CONFIG);
}

describe("CMS dynamic levels & threshold calculations", () => {
  it("uses the ten-minute access window for existing CMS revisions", () => {
    const older = cloneDefault();
    older.rules.linkOpensEarlyMinutes = 1;
    expect(mergeWithDefaultCms(older).rules.linkOpensEarlyMinutes).toBe(10);
  });
  it("reflects modified pass marks and pay thresholds everywhere", () => {
    const custom = cloneDefault();
    // Change Level 1: <= 4.0 LPA, pass >= 35%
    custom.levels[0] = { ...custom.levels[0]!, salaryMaxInr: 400_000, minScore: 35 };
    // Change Level 2: 4.0–7.5 LPA, pass >= 50%
    custom.levels[1] = { ...custom.levels[1]!, salaryMaxInr: 750_000, minScore: 50 };
    // Change Level 3: >7.5 LPA, pass more than 65% (minScore 66)
    custom.levels[2] = { ...custom.levels[2]!, minScore: 66, passMarkMode: "more_than" };

    expect(jobLevel({ type: "FULL_TIME", salaryMax: 400_000 }, custom.levels).level).toBe(1);
    expect(jobLevel({ type: "FULL_TIME", salaryMax: 750_000 }, custom.levels).level).toBe(2);
    expect(jobLevel({ type: "FULL_TIME", salaryMax: 800_000 }, custom.levels).level).toBe(3);

    expect(levelForAttempt(34, 1, custom.levels)).toBeNull();
    expect(levelForAttempt(35, 1, custom.levels)).toBe(1);
    expect(levelForAttempt(49, 2, custom.levels)).toBeNull();
    expect(levelForAttempt(50, 2, custom.levels)).toBe(2);
    expect(levelForAttempt(65, 3, custom.levels)).toBeNull();
    expect(levelForAttempt(66, 3, custom.levels)).toBe(3);
    expect(modesForLevel(1, custom.levels)).toEqual(["ONLINE", "CENTRE"]);
    expect(modesForLevel(3, custom.levels)).toEqual(["CENTRE"]);

    expect(passMarkLabel(1, custom.levels)).toBe("35%");
    expect(passMarkLabel(3, custom.levels)).toBe("more than 65%");
    expect(passMarkShort(3, custom.levels)).toBe("Pass 66%");
    expect(passMarksFromLevels(custom.levels)).toEqual([
      { at: 35, label: "35", levels: "L1" },
      { at: 50, label: "50", levels: "L2" },
      { at: 66, label: "65+", levels: "L3" },
    ]);
  });

  it("supports adding Level 4 dynamically and clamping eligibility cleanly", () => {
    const custom = cloneDefault();
    custom.levels[2] = {
      ...custom.levels[2]!,
      salaryMaxInr: 1_000_000,
      stipendMaxInr: 35_000,
    };
    custom.levels.push({
      level: 4,
      name: "Executive",
      minScore: 80,
      passMarkMode: "at_least",
      salaryMaxInr: null,
      stipendMaxInr: null,
      roundMinutes: 75,
      online: false,
      where: "PW centre round",
      paySummary: "Above ₹10 LPA",
      rolesSummary: "Lead roles",
      salaryLabel: "Above ₹10 LPA",
      stipendLabel: "Above ₹35k/mo",
      drivesLabel: "Flagship drives",
      perks: ["Unlocks all levels"],
    });

    const res = validateCmsConfig(custom);
    expect(res.ok).toBe(true);
    expect(jobLevel({ type: "FULL_TIME", salaryMax: 1_200_000 }, custom.levels).level).toBe(4);
    expect(levelForAttempt(82, 4, custom.levels)).toBe(4);
    expect(modesForLevel(4, custom.levels)).toEqual(["CENTRE"]);
    expect(jobEligibility(4, 3, custom.levels)).toEqual({
      eligible: false,
      need: 4,
      have: 3,
    });
    expect(jobEligibility(4, 4, custom.levels)).toEqual({
      eligible: true,
      need: 4,
      have: 4,
    });
  });

  it("rejects overlapping salary caps, non-sequential tiers, inverted pass marks, and unsafe links", () => {
    const badSalary = cloneDefault();
    badSalary.levels[1]!.salaryMaxInr = badSalary.levels[0]!.salaryMaxInr;
    const resSalary = validateCmsConfig(badSalary);
    expect(resSalary.ok).toBe(false);

    const badPassMark = cloneDefault();
    badPassMark.levels[0]!.minScore = 70;
    badPassMark.levels[1]!.minScore = 50;
    const resPass = validateCmsConfig(badPassMark);
    expect(resPass.ok).toBe(false);

    const badGap = cloneDefault();
    badGap.levels[2]!.level = 4;
    const resGap = validateCmsConfig(badGap);
    expect(resGap.ok).toBe(false);

    const badUrl = cloneDefault();
    badUrl.content.hero.announcementHref = "javascript:alert(1)";
    const resUrl = validateCmsConfig(badUrl);
    expect(resUrl.ok).toBe(false);

    const badSlot = cloneDefault();
    badSlot.rules.onlineRound.slots = ["25:99"];
    const resSlot = validateCmsConfig(badSlot);
    expect(resSlot.ok).toBe(false);
  });
});

describe("CMS dynamic content, templates, and resilience", () => {
  it("substitutes dynamic rule and pass mark tokens in copy", () => {
    const custom = cloneDefault();
    custom.rules.reattemptDays = 21;
    custom.rules.passportValidMonths = 6;
    custom.rules.applicationsPerPassport = 5;
    custom.rules.onlineRound.minutes = 40;
    custom.rules.centreRound.minutes = 55;
    custom.levels[0]!.minScore = 35;

    expect(
      formatCmsTemplate(
        "Wait {{reattemptDays}}d · {{validMonths}}m · {{applicationsPerPassport}} apps · {{onlineMinutes}}/{{centreMinutes}}m · Pass {{passMark1}}",
        custom,
      ),
    ).toBe("Wait 21d · 6m · 5 apps · 40/55m · Pass 35%");

    const sample = buildSamplePassport(custom.rules);
    expect(sample.applicationsTotal).toBe(5);
    expect(roundFormatFor(custom.rules, custom.levels).ONLINE.minutes).toBe(40);
    expect(passMarkText(sortedLevels(custom.levels)[0]!)).toBe("35%");
    expect(levelLimitsSummary(custom.levels)).toContain("L1");
  });

  it("merges partial or stale saved config safely onto current defaults", () => {
    const merged = mergeWithDefaultCms({
      content: {
        hero: {
          headlinePrimary: "Custom Headline",
          announcementEnabled: true,
          announcementText: "Live Hiring Drive",
        },
      },
    });
    expect(merged.content.hero.headlinePrimary).toBe("Custom Headline");
    expect(merged.content.hero.announcementText).toBe("Live Hiring Drive");
    expect(merged.levels.length).toBe(DEFAULT_CMS_CONFIG.levels.length);
    expect(merged.rules.reattemptDays).toBe(DEFAULT_CMS_CONFIG.rules.reattemptDays);

    expect(mergeWithDefaultCms("invalid-payload")).toEqual(DEFAULT_CMS_CONFIG);
  });

  it("exposes shared CMS sections with icons and resolves unknown sections to the first", () => {
    expect(CMS_CATEGORIES.length).toBe(8);
    expect(DEFAULT_CMS_SECTION).toBe("levels");
    for (const cat of CMS_CATEGORIES) {
      expect(cat.label.length).toBeGreaterThan(0);
      expect(cat.icon).toBeDefined();
      expect(resolveCmsSection(cat.id)).toBe(cat.id);
    }
    expect(resolveCmsSection(undefined)).toBe(DEFAULT_CMS_SECTION);
    expect(resolveCmsSection(null)).toBe(DEFAULT_CMS_SECTION);
    expect(resolveCmsSection("unknown-section")).toBe(DEFAULT_CMS_SECTION);
  });
});
