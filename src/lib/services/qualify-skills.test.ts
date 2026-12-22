import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";

const db = vi.hoisted(() => ({
  qualificationBooking: { findUnique: vi.fn(), updateMany: vi.fn() },
  passport: { findFirst: vi.fn(), findUnique: vi.fn(), update: vi.fn(), create: vi.fn() },
  $executeRaw: vi.fn(),
  $transaction: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ prisma: db }));
vi.mock("@/lib/services/cms", () => ({ getPublishedCmsConfig: async () => DEFAULT_CMS_CONFIG, readPublishedCmsConfig: async () => DEFAULT_CMS_CONFIG }));
vi.mock("@/lib/services/qualification-schedule", () => ({}));
vi.mock("@/lib/services/lineupx-rounds", () => ({}));
vi.mock("@/lib/services/centres", () => ({ centreSelect: {} }));
vi.mock("@/lib/services/photo", () => ({}));
vi.mock("@/lib/env", () => ({}));

import { declareResult } from "@/lib/services/qualify";

const now = new Date("2026-12-21T07:00:00Z");
const passport = {
  id: "passport-1",
  level: 1,
  validTo: new Date("2027-03-21T07:00:00Z"),
  booking: { level: 1 },
  skills: ["JavaScript"],
  applicationsTotal: 3,
  _count: { applications: 1 },
};

beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockImplementation(async (callback) => callback(db));
  db.qualificationBooking.findUnique.mockResolvedValue({
    id: "test-1",
    userId: "learner-1",
    mode: "ONLINE",
    targetLevel: 1,
    status: "BOOKED",
    requestedSkills: ["React"],
    job: null,
    user: { profile: { skills: ["JavaScript", "Unverified skill"] } },
  });
  db.qualificationBooking.updateMany.mockResolvedValue({ count: 1 });
  db.passport.findFirst.mockResolvedValue(passport);
  db.passport.findUnique.mockResolvedValue(null);
});

describe("passport skill assessments", () => {
  it("does not add skills from a historical skill-only round", async () => {
    const result = await declareResult("test-1", { sections: { areas: [], overall: 80 } }, now);
    expect(result).toMatchObject({ ok: true, passport: null });
    expect(db.passport.update).not.toHaveBeenCalled();
    expect(db.passport.create).not.toHaveBeenCalled();
  });

  it("rejects a manually entered passing grade for a targeted skill test", async () => {
    expect(await declareResult("test-1", { areas: [100, 100, 100, 100] }, now)).toEqual({
      ok: false,
      error: "SKILL_ASSESSMENT_REQUIRED",
    });
    expect(db.passport.update).not.toHaveBeenCalled();
  });

  it("does not add skills on failure or repeated grading", async () => {
    expect(
      await declareResult("test-1", { sections: { areas: [], overall: 0 } }, now),
    ).toMatchObject({ ok: true, passport: null });
    db.qualificationBooking.updateMany.mockResolvedValue({ count: 0 });
    expect(
      await declareResult("test-1", { sections: { areas: [], overall: 80 } }, now),
    ).toMatchObject({ ok: false });
    expect(db.passport.update).not.toHaveBeenCalled();
    expect(db.passport.create).not.toHaveBeenCalled();
  });

  it("retains the issued skills when renewing the existing passport", async () => {
    db.qualificationBooking.findUnique.mockResolvedValue({id: "test-1", userId: "learner-1", mode: "ONLINE", targetLevel: 1, status: "BOOKED", requestedSkills: [], job: null, user: { profile: { skills: ["JavaScript", "React"] } }});
    expect(await declareResult("test-1", { sections: { areas: [], overall: 80 } }, now)).toMatchObject({ok:true, passport:"upgraded"});
    expect(db.passport.update).toHaveBeenCalledWith({ where: { id: passport.id }, data: expect.objectContaining({skills:["JavaScript"],applicationsTotal:4}) });
    expect(db.passport.create).not.toHaveBeenCalled();
  });
});
