import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";

const mockUpdateTag = vi.fn();
const mockRevalidatePath = vi.fn();
const mockRequireAdmin = vi.fn();

const state = {
  configRow: null as null | {
    id: string;
    draftData: unknown;
    draftUpdatedBy: string | null;
    draftUpdatedAt: Date;
    publishedRevisionId: string | null;
    publishedRevision: null | {
      id: string;
      version: number;
      summary: string;
      data: unknown;
      publishedBy: string;
      restoredFromId: string | null;
      createdAt: Date;
    };
  },
  revisions: [] as Array<{
    id: string;
    version: number;
    summary: string;
    data: unknown;
    publishedBy: string;
    restoredFromId: string | null;
    createdAt: Date;
  }>,
  jobs: [
    {
      id: "job-1",
      status: "PUBLISHED",
      level: 1,
      type: "FULL_TIME",
      salaryMin: 300_000,
      salaryMax: 380_000,
      stipendMin: null,
      stipendMax: null,
      ppoCtcMin: null,
      ppoCtcMax: null,
    },
  ],
};

const mockPrisma = {
  cmsConfigState: {
    findUnique: vi.fn(async () => state.configRow),
    upsert: vi.fn(
      async ({
        create,
        update,
      }: {
        create: {
          draftData: unknown;
          draftUpdatedBy: string | null;
          draftUpdatedAt: Date;
          publishedRevisionId?: string;
        };
        update: {
          draftData: unknown;
          draftUpdatedBy: string | null;
          draftUpdatedAt: Date;
          publishedRevisionId?: string;
        };
      }) => {
        if (!state.configRow) {
          const rev = create.publishedRevisionId
            ? (state.revisions.find((r) => r.id === create.publishedRevisionId) ?? null)
            : null;
          state.configRow = {
            id: "default",
            draftData: create.draftData,
            draftUpdatedBy: create.draftUpdatedBy,
            draftUpdatedAt: create.draftUpdatedAt,
            publishedRevisionId: create.publishedRevisionId ?? null,
            publishedRevision: rev,
          };
        } else {
          const nextPubId =
            update.publishedRevisionId !== undefined
              ? update.publishedRevisionId
              : state.configRow.publishedRevisionId;
          const rev = nextPubId ? (state.revisions.find((r) => r.id === nextPubId) ?? null) : null;
          state.configRow = {
            ...state.configRow,
            draftData: update.draftData,
            draftUpdatedBy: update.draftUpdatedBy,
            draftUpdatedAt: update.draftUpdatedAt,
            publishedRevisionId: nextPubId,
            publishedRevision: rev,
          };
        }
        return state.configRow;
      },
    ),
  },
  cmsRevision: {
    findMany: vi.fn(async () => [...state.revisions].sort((a, b) => b.version - a.version)),
    findFirst: vi.fn(async () => {
      const sorted = [...state.revisions].sort((a, b) => b.version - a.version);
      return sorted[0] ?? null;
    }),
    findUnique: vi.fn(
      async ({ where }: { where: { id: string } }) =>
        state.revisions.find((r) => r.id === where.id) ?? null,
    ),
    deleteMany: vi.fn(async ({ where }: { where: { id: string; activeFor: { is: null } } }) => {
      if (where.id === state.configRow?.publishedRevisionId) return { count: 0 };
      const before = state.revisions.length;
      state.revisions = state.revisions.filter((revision) => revision.id !== where.id);
      return { count: before - state.revisions.length };
    }),
    create: vi.fn(
      async ({
        data,
      }: {
        data: {
          version: number;
          summary: string;
          data: unknown;
          publishedBy: string;
          restoredFromId?: string | null;
          createdAt: Date;
        };
      }) => {
        const created = {
          id: `rev-${data.version}`,
          version: data.version,
          summary: data.summary,
          data: data.data,
          publishedBy: data.publishedBy,
          restoredFromId: data.restoredFromId ?? null,
          createdAt: data.createdAt,
        };
        state.revisions.push(created);
        return created;
      },
    ),
  },
  job: {
    findMany: vi.fn(async () => state.jobs),
    update: vi.fn(async ({ where, data }: { where: { id: string }; data: { level: number } }) => {
      const target = state.jobs.find((j) => j.id === where.id);
      if (target) target.level = data.level;
      return target;
    }),
  },
  passport: {
    updateMany: vi.fn(async () => ({ count: 4 })),
  },
  qualificationBooking: { findMany: vi.fn(async () => []) },
  $executeRaw: vi.fn(async () => 0),
  $transaction: vi.fn(async (fn: (tx: unknown) => Promise<unknown>) => fn(mockPrisma)),
};

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
  revalidatePath: mockRevalidatePath,
  updateTag: mockUpdateTag,
}));
vi.mock("@/lib/db", () => ({
  prisma: mockPrisma,
  prismaRead: mockPrisma,
}));
vi.mock("@/lib/admin/auth", () => ({
  requireAdmin: mockRequireAdmin,
}));

const { getAdminCmsWorkspace, getPublishedCmsConfig, restoreCmsRevision, saveCmsDraft } =
  await import("@/lib/services/cms");
const { deleteCmsRevisionAction, discardCmsDraftAction, publishCmsAction, restoreCmsRevisionAction, saveCmsDraftAction } =
  await import("@/app/admin/cms/actions");

describe("CMS draft, publish, restore workflow & security", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.configRow = null;
    state.revisions = [];
    state.jobs = [
      {
        id: "job-1",
        status: "PUBLISHED",
        level: 2, // 3.8 LPA sits in Level 2 under default 3.5 LPA cap
        type: "FULL_TIME",
        salaryMin: 300_000,
        salaryMax: 380_000,
        stipendMin: null,
        stipendMax: null,
        ppoCtcMin: null,
        ppoCtcMax: null,
      },
    ];
    mockRequireAdmin.mockResolvedValue({ email: "admin@jobspace.test" });
  });

  it("isolates saved Draft from Live Published view until Publish", async () => {
    const draftCfg = structuredClone(DEFAULT_CMS_CONFIG);
    draftCfg.content.hero.announcementEnabled = true;
    draftCfg.content.hero.announcementText = "Preview Only Banner";

    const saveRes = await saveCmsDraftAction(draftCfg);
    expect(saveRes.ok).toBe(true);
    expect(saveRes.workspace?.hasUnpublishedChanges).toBe(true);
    expect(saveRes.workspace?.draft.content.hero.announcementText).toBe("Preview Only Banner");

    // Cache tags were NOT invalidated and public page still gets default published version
    expect(mockUpdateTag).not.toHaveBeenCalled();
    const publicCfg = await getPublishedCmsConfig();
    expect(publicCfg.content.hero.announcementEnabled).toBe(false);
    expect(publicCfg.content.hero.announcementText).toBe("");
  });

  it("publishes sequentially, invalidates caches, and recalculates active jobs when thresholds change", async () => {
    const custom = structuredClone(DEFAULT_CMS_CONFIG);
    // Raise Level 1 salary cap from 3.5 LPA to 4.0 LPA so 3.8 LPA job moves from Level 2 -> Level 1
    custom.levels[0]!.salaryMaxInr = 400_000;
    custom.content.hero.headlinePrimary = "Published Live Headline";

    const pubRes = await publishCmsAction(custom, "Raised Level 1 cap to 4 LPA");
    expect(pubRes.ok).toBe(true);
    expect(pubRes.message).toContain("v1");
    expect(pubRes.message).toContain("Recalculated levels for 1 job");
    expect(state.jobs[0]?.level).toBe(1);
    expect(mockUpdateTag).toHaveBeenCalledWith("cms-config");
    expect(mockUpdateTag).toHaveBeenCalledWith("jobs");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/", "layout");

    const live = await getPublishedCmsConfig();
    expect(live.content.hero.headlinePrimary).toBe("Published Live Headline");
    expect(live.levels[0]?.salaryMaxInr).toBe(400_000);
  });

  it("moves every active passport by the change in applications per passport", async () => {
    const more = structuredClone(DEFAULT_CMS_CONFIG);
    more.rules.applicationsPerPassport = DEFAULT_CMS_CONFIG.rules.applicationsPerPassport + 2;

    const res = await publishCmsAction(more, "Two more applications per passport");
    expect(res.ok).toBe(true);
    expect(mockPrisma.passport.updateMany).toHaveBeenCalledTimes(1);
    const call = mockPrisma.passport.updateMany.mock.calls[0] as unknown as [
      { where: { validTo: { gt: Date } }; data: { applicationsTotal: { increment: number } } },
    ];
    expect(call[0].data.applicationsTotal.increment).toBe(2);
    expect(call[0].where.validTo.gt).toBeInstanceOf(Date);
    expect(res.message).toContain("Updated applications on 4 active passports");

    // Publishing again with the same number leaves passports alone.
    await publishCmsAction(more, "No change");
    expect(mockPrisma.passport.updateMany).toHaveBeenCalledTimes(1);
  });

  it("restores previous version cleanly with new sequential revision and restores job levels", async () => {
    const v1 = structuredClone(DEFAULT_CMS_CONFIG);
    v1.content.footer.brandName = "Brand V1";
    await publishCmsAction(v1, "Publish V1");

    const v2 = structuredClone(v1);
    v2.content.footer.brandName = "Brand V2";
    v2.levels[0]!.salaryMaxInr = 400_000;
    await publishCmsAction(v2, "Publish V2");
    expect(state.jobs[0]?.level).toBe(1);

    const restoreRes = await restoreCmsRevisionAction("rev-1", "publish");
    expect(restoreRes.ok).toBe(true);
    expect(restoreRes.workspace?.publishedVersion).toBe(3);
    expect(restoreRes.workspace?.revisions[0]?.restoredFromId).toBe("rev-1");
    expect(state.jobs[0]?.level).toBe(2);

    const live = await getPublishedCmsConfig();
    expect(live.content.footer.brandName).toBe("Brand V1");

    // Check draft discard resets back to live
    await saveCmsDraft(
      {
        ...live,
        content: { ...live.content, hero: { ...live.content.hero, headlinePrimary: "Temp Draft" } },
      },
      "admin@jobspace.test",
    );
    expect((await getAdminCmsWorkspace()).hasUnpublishedChanges).toBe(true);
    await discardCmsDraftAction();
    expect((await getAdminCmsWorkspace()).hasUnpublishedChanges).toBe(false);
    expect(restoreCmsRevision).toBeDefined();
  });

  it("deletes historical revisions while protecting the live version and keeping version numbering", async () => {
    await publishCmsAction(DEFAULT_CMS_CONFIG, "First version");
    await publishCmsAction(DEFAULT_CMS_CONFIG, "Live version");
    expect((await deleteCmsRevisionAction("rev-2")).ok).toBe(false);
    const deleted = await deleteCmsRevisionAction("rev-1");
    expect(deleted.ok).toBe(true);
    expect(deleted.workspace?.publishedVersion).toBe(2);
    expect(deleted.workspace?.revisions.map((revision) => revision.version)).toEqual([2]);
    expect((await restoreCmsRevisionAction("rev-1", "draft")).ok).toBe(false);
    expect((await deleteCmsRevisionAction("rev-1")).ok).toBe(false);
    expect((await publishCmsAction(DEFAULT_CMS_CONFIG, "Next version")).workspace?.publishedVersion).toBe(3);
  });

  it("blocks non-admin access on every CMS mutation before touching database", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("NEXT_REDIRECT:/admin/login?next=%2Fadmin%2Fcms"));

    await expect(saveCmsDraftAction(DEFAULT_CMS_CONFIG)).rejects.toThrow("NEXT_REDIRECT");
    await expect(publishCmsAction(DEFAULT_CMS_CONFIG, "hack")).rejects.toThrow("NEXT_REDIRECT");
    await expect(discardCmsDraftAction()).rejects.toThrow("NEXT_REDIRECT");
    await expect(deleteCmsRevisionAction("rev-1")).rejects.toThrow("NEXT_REDIRECT");
    await expect(restoreCmsRevisionAction("rev-1", "publish")).rejects.toThrow("NEXT_REDIRECT");

    expect(mockPrisma.cmsConfigState.upsert).not.toHaveBeenCalled();
    expect(mockPrisma.cmsRevision.create).not.toHaveBeenCalled();
    expect(mockPrisma.cmsRevision.deleteMany).not.toHaveBeenCalled();
  });
});
