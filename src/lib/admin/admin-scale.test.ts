import { beforeEach, describe, expect, it, vi } from "vitest";
import { categoryMutationSchema } from "@/lib/admin/category";
import {
  ADMIN_COUNT_CAP,
  decodeAdminCursor,
  encodeAdminCursor,
  formatCappedCount,
} from "@/lib/admin/pagination";

const mockAssertAdmin = vi.fn();
const mockUpdateTag = vi.fn();
const mockRevalidatePath = vi.fn();

const state = {
  categories: [
    {
      id: "cat-1",
      slug: "tech",
      name: "Tech",
      icon: "code",
      sortOrder: 1,
      createdAt: new Date("2026-11-01T00:00:00Z"),
      updatedAt: new Date("2026-11-01T00:00:00Z"),
    },
    {
      id: "cat-2",
      slug: "sales-ops",
      name: "Sales and ops",
      icon: "chart",
      sortOrder: 2,
      createdAt: new Date("2026-11-02T00:00:00Z"),
      updatedAt: new Date("2026-11-02T00:00:00Z"),
    },
  ],
  jobCountByCategory: { "cat-1": 4, "cat-2": 0 } as Record<string, number>,
  jobs: [{ id: "job-1", title: "Frontend Engineer" }],
};

const mockPrisma = {
  category: {
    findFirst: vi.fn(
      async ({
        where,
      }: {
        where: { id?: { not: string }; OR: Array<{ slug?: string; name?: { equals: string } }> };
      }) => {
        const slugMatch = where.OR.find((c) => c.slug)?.slug;
        const nameMatch = where.OR.find((c) => c.name)?.name?.equals.toLowerCase();
        return (
          state.categories.find(
            (c) =>
              c.id !== where.id?.not &&
              ((slugMatch && c.slug === slugMatch) ||
                (nameMatch && c.name.toLowerCase() === nameMatch)),
          ) ?? null
        );
      },
    ),
    findUnique: vi.fn(
      async ({ where }: { where: { id: string } }) =>
        state.categories.find((c) => c.id === where.id) ?? null,
    ),
    findMany: vi.fn(async () => state.categories),
    count: vi.fn(async () => state.categories.length),
    create: vi.fn(
      async ({
        data,
      }: {
        data: { name: string; slug: string; icon: string; sortOrder: number };
      }) => {
        const created = {
          id: `cat-${state.categories.length + 1}`,
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        state.categories.push(created);
        return created;
      },
    ),
    update: vi.fn(
      async ({
        where,
        data,
      }: {
        where: { id: string };
        data: { name: string; slug: string; icon: string; sortOrder: number };
      }) => {
        const target = state.categories.find((c) => c.id === where.id);
        if (!target) return null;
        Object.assign(target, data);
        return target;
      },
    ),
    delete: vi.fn(async ({ where }: { where: { id: string } }) => {
      const idx = state.categories.findIndex((c) => c.id === where.id);
      if (idx >= 0) state.categories.splice(idx, 1);
      return { id: where.id };
    }),
  },
  job: {
    count: vi.fn(async ({ where }: { where?: { categoryId?: string } }) =>
      where?.categoryId ? (state.jobCountByCategory[where.categoryId] ?? 0) : state.jobs.length,
    ),
    findUnique: vi.fn(
      async ({ where }: { where: { id: string } }) =>
        state.jobs.find((j) => j.id === where.id) ?? null,
    ),
    findMany: vi.fn(async () => state.jobs),
    delete: vi.fn(async ({ where }: { where: { id: string } }) => {
      const idx = state.jobs.findIndex((j) => j.id === where.id);
      if (idx >= 0) state.jobs.splice(idx, 1);
      return { id: where.id };
    }),
    update: vi.fn(async ({ where, data }: { where: { id: string }; data: { status: string } }) => {
      const job = state.jobs.find((item) => item.id === where.id);
      return job && Object.assign(job, data);
    }),
    groupBy: vi.fn(async () => []),
  },
  qualificationBooking: { count: vi.fn(async () => 0) },
  application: {
    count: vi.fn(async () => 0),
    findMany: vi.fn(async () => []),
  },
  user: {
    findMany: vi.fn(async (): Promise<unknown[]> => []),
  },
  $queryRaw: vi.fn(async (): Promise<unknown[]> => []),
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
  assertAdmin: mockAssertAdmin,
}));

const { createCategoryAction, deleteCategoryAction, updateCategoryAction } =
  await import("@/app/admin/categories/actions");
const { deleteJobAction } = await import("@/app/admin/actions");
const { listCategoriesForAdmin } = await import("@/lib/services/admin-categories");
const { getAdminStats, listAdminJobs } = await import("@/lib/services/admin-jobs");

describe("Admin scalability cursors, validation, CRUD & dashboard previews", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAssertAdmin.mockResolvedValue(undefined);
    state.categories = [
      {
        id: "cat-1",
        slug: "tech",
        name: "Tech",
        icon: "code",
        sortOrder: 1,
        createdAt: new Date("2026-11-01T00:00:00Z"),
        updatedAt: new Date("2026-11-01T00:00:00Z"),
      },
      {
        id: "cat-2",
        slug: "sales-ops",
        name: "Sales and ops",
        icon: "chart",
        sortOrder: 2,
        createdAt: new Date("2026-11-02T00:00:00Z"),
        updatedAt: new Date("2026-11-02T00:00:00Z"),
      },
    ];
    state.jobCountByCategory = { "cat-1": 4, "cat-2": 0 };
    state.jobs = [{ id: "job-1", title: "Frontend Engineer" }];
  });

  it("encodes, decodes, and formats capped admin cursors safely", () => {
    const encoded = encodeAdminCursor("2026-11-30T12:00:00.000Z", "job-42");
    expect(decodeAdminCursor(encoded)).toEqual({ s: "2026-11-30T12:00:00.000Z", id: "job-42" });

    const numEncoded = encodeAdminCursor(15, "cat-9");
    expect(decodeAdminCursor(numEncoded)).toEqual({ s: 15, id: "cat-9" });

    expect(decodeAdminCursor("not-valid-base64!")).toBeNull();
    expect(decodeAdminCursor("x".repeat(400))).toBeNull();

    expect(formatCappedCount(ADMIN_COUNT_CAP, true, "job", "jobs")).toBe("10,000+ jobs");
    expect(formatCappedCount(1, false, "category", "categories")).toBe("1 category");
    expect(formatCappedCount(12, false, "category", "categories")).toBe("12 categories");
  });

  it("validates category fields and rejects invalid icons or too-short names", () => {
    expect(
      categoryMutationSchema.safeParse({
        name: "  Data Science & AI  ",
        icon: "code",
        sortOrder: "3",
      }).success,
    ).toBe(true);

    expect(
      categoryMutationSchema.safeParse({
        name: "A",
        icon: "code",
        sortOrder: 0,
      }).success,
    ).toBe(false);

    expect(
      categoryMutationSchema.safeParse({
        name: "Finance",
        icon: "invalid-icon",
        sortOrder: 0,
      }).success,
    ).toBe(false);
  });

  it("prevents duplicate categories, blocks deleting active categories, and invalidates caches on CRUD", async () => {
    const dup = await createCategoryAction({ name: "tech", icon: "code", sortOrder: 1 });
    expect(dup.ok).toBe(false);
    expect(dup.message).toContain("already exists");

    const okCreate = await createCategoryAction({
      name: "Design & UX",
      icon: "book",
      sortOrder: 3,
    });
    expect(okCreate.ok).toBe(true);
    expect(mockUpdateTag).toHaveBeenCalledWith("admin-categories");
    expect(mockUpdateTag).toHaveBeenCalledWith("admin-dashboard");

    const okUpdate = await updateCategoryAction("cat-2", {
      name: "Operations & Sales",
      icon: "chart",
      sortOrder: 5,
    });
    expect(okUpdate.ok).toBe(true);

    // Deleting cat-1 fails because 4 jobs are assigned to it
    const blockedDelete = await deleteCategoryAction("cat-1");
    expect(blockedDelete.ok).toBe(false);
    expect(blockedDelete.message).toContain("Cannot delete");

    // Deleting unused cat-2 succeeds cleanly
    const okDelete = await deleteCategoryAction("cat-2");
    expect(okDelete.ok).toBe(true);
  });

  it("deletes jobs transactionally, updates dashboard tags, and guards non-admin access", async () => {
    const delOk = await deleteJobAction("job-1");
    expect(delOk.ok).toBe(true);
    expect(state.jobs).toHaveLength(0);
    expect(mockUpdateTag).toHaveBeenCalledWith("jobs");
    expect(mockUpdateTag).toHaveBeenCalledWith("admin-dashboard");

    mockAssertAdmin.mockRejectedValue(new Error("Sign in as admin first."));
    await expect(
      createCategoryAction({ name: "Ops", icon: "briefcase", sortOrder: 0 }),
    ).rejects.toThrow("Sign in as admin first.");
    await expect(deleteJobAction("job-1")).rejects.toThrow("Sign in as admin first.");
  });

  it("archives jobs with application history while retaining the record", async () => {
    mockPrisma.application.count.mockResolvedValueOnce(1);
    const result = await deleteJobAction("job-1");
    expect(result.ok).toBe(true);
    expect(result.message).toContain("Archived");
    expect(mockPrisma.job.delete).not.toHaveBeenCalled();
    expect(mockPrisma.job.update).toHaveBeenCalledWith({ where: { id: "job-1" }, data: { status: "CLOSED" } });
  });

  it("computes dashboard hasMore only when records exceed preview limit (5) and supports keyset page slices", async () => {
    // Return 6 categories (> 5 limit) -> hasMoreCategories should be true, truncated to 5
    const sixCategories = Array.from({ length: 6 }, (_, i) => ({
      id: `c-${i}`,
      slug: `cat-${i}`,
      name: `Category ${i}`,
      icon: "briefcase",
      sortOrder: i,
      createdAt: new Date("2026-11-10T00:00:00Z"),
      updatedAt: new Date("2026-11-10T00:00:00Z"),
    }));
    // getAdminStats executes statusCounts ($queryRaw #1) then getRecentCategoriesForDashboard ($queryRaw #2)
    mockPrisma.$queryRaw.mockResolvedValueOnce([]).mockResolvedValueOnce(sixCategories);
    const stats = await getAdminStats();
    expect(stats.categories).toHaveLength(5);
    expect(stats.hasMoreCategories).toBe(true);
    expect(stats.hasMoreJobs).toBe(false);

    // Simulate 21 category rows returned -> hasNext true & sliced to 20
    const twentyOneCats = Array.from({ length: 21 }, (_, i) => ({
      id: `cid-${i}`,
      slug: `slug-${i}`,
      name: `Cat ${i}`,
      icon: "briefcase",
      sortOrder: i,
      createdAt: new Date("2026-11-10T00:00:00Z"),
      updatedAt: new Date("2026-11-10T00:00:00Z"),
    }));
    mockPrisma.$queryRaw
      .mockResolvedValueOnce(twentyOneCats)
      .mockResolvedValueOnce([{ count: 10_001 }]);
    const catPage = await listCategoriesForAdmin({ filter: "all", sort: "sortOrder_asc" });
    expect(catPage.rows).toHaveLength(20);
    expect(catPage.hasNext).toBe(true);
    expect(catPage.totalCapped).toBe(true);
    expect(catPage.nextCursor).toBeTruthy();

    // Simulate 21 job rows returned -> hasNext true & sliced to 20
    const twentyOneJobs = Array.from({ length: 21 }, (_, i) => ({
      id: `jid-${i}`,
      title: `Job ${i}`,
      city: "Bengaluru",
      workMode: "HYBRID",
      type: "FULL_TIME",
      salaryMin: 400_000,
      salaryMax: 600_000,
      stipendMin: null,
      stipendMax: null,
      openings: 2,
      applicantsCount: i,
      status: "PUBLISHED",
      level: 2,
      updatedAt: new Date("2026-11-20T00:00:00Z"),
      createdAt: new Date("2026-11-19T00:00:00Z"),
      companyName: "Acme",
      logoColor: "#111111",
      logoUrl: null,
      categoryName: "Tech",
      categorySlug: "tech",
    }));
    mockPrisma.$queryRaw
      .mockResolvedValueOnce(twentyOneJobs)
      .mockResolvedValueOnce([{ count: 25 }]);
    const jobPage = await listAdminJobs({});
    expect(jobPage.jobs).toHaveLength(20);
    expect(jobPage.hasNext).toBe(true);
    expect(jobPage.nextCursor).toBeTruthy();
  });
});
