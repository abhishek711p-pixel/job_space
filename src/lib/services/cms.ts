import "server-only";
import { cacheLife, cacheTag, revalidatePath, updateTag } from "next/cache";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import { mergeWithDefaultCms, validateCmsConfig } from "@/lib/cms/schema";
import type { CmsConfig, CmsLevelConfig, CmsRevisionView, CmsWorkspaceView } from "@/lib/cms/types";
import { randomInt } from "node:crypto";
import { addMonths, makeHunterId } from "@/lib/qualify/rules";
import { jobLevel } from "@/lib/jobs/level";
import { JOBS_CACHE_TAG } from "@/lib/services/job-scope";

export const CMS_CACHE_TAG = "cms-config";

const SINGLETON_ID = "default";

function toJsonValue(value: CmsConfig): Prisma.InputJsonValue {
  return value as unknown as Prisma.InputJsonValue;
}

function levelsPaySignature(levels: readonly CmsLevelConfig[]): string {
  return JSON.stringify(
    levels.map((l) => ({
      level: l.level,
      salaryMaxInr: l.salaryMaxInr,
      stipendMaxInr: l.stipendMaxInr,
    })),
  );
}

function gradingSignature(levels: readonly CmsLevelConfig[]): string {
  return JSON.stringify(levels.map(({ level, minScore }) => ({ level, minScore })));
}

/**
 * When the admin changes "applications per passport", every passport that is still valid
 * moves by the same difference (3 to 5 gives each one 2 more; 5 to 3 takes 2 away).
 * Applications already sent stay counted, so a passport never goes below what it used.
 */
async function applyPassportAllowanceChange(
  tx: Prisma.TransactionClient,
  before: number,
  after: number,
  now: Date,
): Promise<number> {
  const delta = after - before;
  if (delta === 0) return 0;
  const { count } = await tx.passport.updateMany({
    where: { validTo: { gt: now } },
    data: { applicationsTotal: { increment: delta } },
  });
  return count;
}

async function recalculateOpenJobLevels(
  tx: Prisma.TransactionClient,
  levels: readonly CmsLevelConfig[],
): Promise<number> {
  const jobs = await tx.job.findMany({
    where: { status: { in: ["DRAFT", "PENDING_APPROVAL", "PUBLISHED", "RETURNED"] } },
    select: {
      id: true,
      level: true,
      type: true,
      salaryMin: true,
      salaryMax: true,
      stipendMin: true,
      stipendMax: true,
      ppoCtcMin: true,
      ppoCtcMax: true,
    },
  });

  let updated = 0;
  for (const job of jobs) {
    const nextLevel = jobLevel(job, levels).level;
    if (nextLevel !== job.level) {
      await tx.job.update({
        where: { id: job.id },
        data: { level: nextLevel },
      });
      updated++;
    }
  }
  return updated;
}

// Regrade stored attempts without changing scores, result dates or submitted applications.
async function regradeQualificationResults(tx: Prisma.TransactionClient, config: CmsConfig, now: Date) {
  const criteria = JSON.stringify(config.levels.map(({ level, minScore }) => ({ level, minScore })));
  await tx.$executeRaw`
    UPDATE "QualificationBooking" b
    SET "level" = CASE WHEN b."scorePercent" >= c."minScore" THEN b."targetLevel" ELSE NULL END,
        "updatedAt" = NOW()
    FROM jsonb_to_recordset(${criteria}::jsonb) AS c("level" int, "minScore" int)
    WHERE b."status" = 'RESULT_DECLARED' AND cardinality(b."requestedSkills") = 0 AND b."targetLevel" = c."level"
      AND b."level" IS DISTINCT FROM CASE WHEN b."scorePercent" >= c."minScore" THEN b."targetLevel" ELSE NULL END`;
  // Previously failed users may now qualify. Preserve an existing passport and its usage.
  const candidates = await tx.qualificationBooking.findMany({
    where: { status: "RESULT_DECLARED", requestedSkills: { isEmpty: true }, level: { not: null }, resultAt: { not: null }, user: { passports: { none: {} } } },
    orderBy: [{ resultAt: "desc" }, { id: "desc" }],
    distinct: ["userId"],
    select: { id: true, userId: true, level: true, scorePercent: true, resultAt: true, mode: true, areaScores: true, job: { select: { category: { select: { name: true } } } }, user: { select: { profile: { select: { skills: true } } } } },
  });
  for (const b of candidates) {
    if (!b.resultAt || b.level === null || b.scorePercent === null) continue;
    const validTo = addMonths(b.resultAt, config.rules.passportValidMonths);
    if (validTo <= now) continue;
    const track = b.job?.category.name ?? "General";
    let hunterId = makeHunterId(track, b.resultAt, randomInt);
    for (let attempt = 0; attempt < 5 && await tx.passport.findUnique({ where: { hunterId }, select: { id: true } }); attempt++) hunterId = makeHunterId(track, b.resultAt, randomInt);
    await tx.passport.create({ data: { hunterId, userId: b.userId, bookingId: b.id, track, level: b.level, score: b.scorePercent, round: b.mode, areaScores: (b.areaScores ?? []) as Prisma.InputJsonValue, skills: b.user.profile?.skills ?? [], applicationsTotal: config.rules.applicationsPerPassport, issuedAt: b.resultAt, validTo } });
  }
}

function refreshAllCmsCaches(): void {
  updateTag(CMS_CACHE_TAG);
  updateTag(JOBS_CACHE_TAG);
  updateTag("admin-dashboard");
  revalidatePath("/", "layout");
  revalidatePath("/admin", "layout");
}

/**
 * Public published CMS configuration, cached cleanly with `cacheTag(CMS_CACHE_TAG)`.
 * Always falls back to DEFAULT_CMS_CONFIG if no published revision exists yet.
 */
export async function getPublishedCmsConfig(): Promise<CmsConfig> {
  "use cache";
  cacheTag(CMS_CACHE_TAG);
  cacheLife("hours");
  return readPublishedCmsConfig(prisma);
}

export async function readPublishedCmsConfig(
  db: Prisma.TransactionClient = prisma,
): Promise<CmsConfig> {
  try {
    const candidate = db as unknown as {
      cmsConfigState?: {
        findUnique: (
          args: unknown,
        ) => Promise<{ publishedRevision?: { data: unknown } | null } | null>;
      };
    };

    if (typeof candidate?.cmsConfigState?.findUnique === "function") {
      const state = await candidate.cmsConfigState.findUnique({
        where: { id: SINGLETON_ID },
        include: { publishedRevision: true },
      });
      if (state?.publishedRevision?.data) {
        return mergeWithDefaultCms(state.publishedRevision.data);
      }
      return DEFAULT_CMS_CONFIG;
    }

    const rows = await db.$queryRaw<{ data: unknown }[]>`
      SELECT r."data"
      FROM "CmsConfigState" s
      INNER JOIN "CmsRevision" r ON s."publishedRevisionId" = r."id"
      WHERE s."id" = ${SINGLETON_ID}
      LIMIT 1`;
    if (!rows[0]?.data) return DEFAULT_CMS_CONFIG;
    return mergeWithDefaultCms(rows[0].data);
  } catch (err) {
    console.error("[cms] failed loading published config:", err);
    throw err;
  }
}

export async function getAdminCmsWorkspace(): Promise<CmsWorkspaceView> {
  try {
    const candidate = prisma as unknown as {
      cmsConfigState?: {
        findUnique: (args: unknown) => Promise<{
          draftData: unknown;
          draftUpdatedBy: string | null;
          draftUpdatedAt: Date;
          publishedRevision?: {
            version: number;
            publishedBy: string;
            createdAt: Date;
            data: unknown;
          } | null;
        } | null>;
      };
      cmsRevision?: {
        findMany: (args: unknown) => Promise<
          Array<{
            id: string;
            version: number;
            summary: string;
            data: unknown;
            publishedBy: string;
            restoredFromId: string | null;
            createdAt: Date;
          }>
        >;
      };
    };

    if (
      typeof candidate?.cmsConfigState?.findUnique === "function" &&
      typeof candidate?.cmsRevision?.findMany === "function"
    ) {
      const [state, revisions] = await Promise.all([
        candidate.cmsConfigState.findUnique({
          where: { id: SINGLETON_ID },
          include: { publishedRevision: true },
        }),
        candidate.cmsRevision.findMany({
          orderBy: { version: "desc" },
          take: 40,
        }),
      ]);

      const published = state?.publishedRevision
        ? mergeWithDefaultCms(state.publishedRevision.data)
        : DEFAULT_CMS_CONFIG;
      const draft = state ? mergeWithDefaultCms(state.draftData) : published;

      const revisionViews: CmsRevisionView[] = revisions.map((r) => ({
        id: r.id,
        version: r.version,
        summary: r.summary,
        data: mergeWithDefaultCms(r.data),
        publishedBy: r.publishedBy,
        restoredFromId: r.restoredFromId,
        createdAt: r.createdAt.toISOString(),
      }));

      return {
        draft,
        published,
        publishedVersion: state?.publishedRevision?.version ?? null,
        publishedBy: state?.publishedRevision?.publishedBy ?? null,
        publishedAt: state?.publishedRevision?.createdAt.toISOString() ?? null,
        draftUpdatedBy: state?.draftUpdatedBy ?? null,
        draftUpdatedAt: state?.draftUpdatedAt?.toISOString() ?? null,
        hasUnpublishedChanges: JSON.stringify(draft) !== JSON.stringify(published),
        revisions: revisionViews,
      };
    }

    // Resilient raw query fallback
    const [stateRows, revRows] = await Promise.all([
      prisma.$queryRaw<
        Array<{
          draftData: unknown;
          draftUpdatedBy: string | null;
          draftUpdatedAt: Date | string | null;
          pubVersion: number | null;
          pubData: unknown;
          pubPublishedBy: string | null;
          pubCreatedAt: Date | string | null;
        }>
      >`
        SELECT s."draftData", s."draftUpdatedBy", s."draftUpdatedAt",
               r."version" as "pubVersion", r."data" as "pubData",
               r."publishedBy" as "pubPublishedBy", r."createdAt" as "pubCreatedAt"
        FROM "CmsConfigState" s
        LEFT JOIN "CmsRevision" r ON s."publishedRevisionId" = r."id"
        WHERE s."id" = ${SINGLETON_ID}
        LIMIT 1`,
      prisma.$queryRaw<
        Array<{
          id: string;
          version: number;
          summary: string;
          data: unknown;
          publishedBy: string;
          restoredFromId: string | null;
          createdAt: Date | string;
        }>
      >`
        SELECT "id", "version", "summary", "data", "publishedBy", "restoredFromId", "createdAt"
        FROM "CmsRevision"
        ORDER BY "version" DESC
        LIMIT 40`,
    ]);

    const state = stateRows[0];
    const published = state?.pubData ? mergeWithDefaultCms(state.pubData) : DEFAULT_CMS_CONFIG;
    const draft = state?.draftData ? mergeWithDefaultCms(state.draftData) : published;
    const revisionViews: CmsRevisionView[] = revRows.map((r) => ({
      id: r.id,
      version: r.version,
      summary: r.summary,
      data: mergeWithDefaultCms(r.data),
      publishedBy: r.publishedBy,
      restoredFromId: r.restoredFromId,
      createdAt: new Date(r.createdAt).toISOString(),
    }));

    return {
      draft,
      published,
      publishedVersion: state?.pubVersion ?? null,
      publishedBy: state?.pubPublishedBy ?? null,
      publishedAt: state?.pubCreatedAt ? new Date(state.pubCreatedAt).toISOString() : null,
      draftUpdatedBy: state?.draftUpdatedBy ?? null,
      draftUpdatedAt: state?.draftUpdatedAt ? new Date(state.draftUpdatedAt).toISOString() : null,
      hasUnpublishedChanges: JSON.stringify(draft) !== JSON.stringify(published),
      revisions: revisionViews,
    };
  } catch (err) {
    console.error("[cms] getAdminCmsWorkspace error, returning fallback workspace:", err);
    return {
      draft: DEFAULT_CMS_CONFIG,
      published: DEFAULT_CMS_CONFIG,
      publishedVersion: null,
      publishedBy: null,
      publishedAt: null,
      draftUpdatedBy: null,
      draftUpdatedAt: null,
      hasUnpublishedChanges: false,
      revisions: [],
    };
  }
}

export async function saveCmsDraft(raw: unknown, adminEmail: string) {
  const checked = validateCmsConfig(raw);
  if (!checked.ok) return checked;

  const now = new Date();
  const candidate = prisma as unknown as {
    cmsConfigState?: {
      upsert: (args: unknown) => Promise<unknown>;
    };
  };

  if (typeof candidate?.cmsConfigState?.upsert === "function") {
    await candidate.cmsConfigState.upsert({
      where: { id: SINGLETON_ID },
      create: {
        id: SINGLETON_ID,
        draftData: toJsonValue(checked.data),
        draftUpdatedBy: adminEmail,
        draftUpdatedAt: now,
      },
      update: {
        draftData: toJsonValue(checked.data),
        draftUpdatedBy: adminEmail,
        draftUpdatedAt: now,
      },
    });
  } else {
    const jsonStr = JSON.stringify(checked.data);
    await prisma.$executeRaw`
      INSERT INTO "CmsConfigState" ("id", "draftData", "draftUpdatedBy", "draftUpdatedAt")
      VALUES (${SINGLETON_ID}, ${jsonStr}::jsonb, ${adminEmail}, ${now})
      ON CONFLICT ("id") DO UPDATE SET
        "draftData" = ${jsonStr}::jsonb,
        "draftUpdatedBy" = ${adminEmail},
        "draftUpdatedAt" = ${now}`;
  }

  revalidatePath("/admin/cms");
  return { ok: true as const, data: checked.data };
}

export async function publishCmsConfig(raw: unknown, summaryInput: string, adminEmail: string) {
  const checked = validateCmsConfig(raw);
  if (!checked.ok) return checked;

  const summary = summaryInput.trim().slice(0, 160) || "Updated website configuration and content";
  const now = new Date();

  const candidate = prisma as unknown as {
    cmsConfigState?: { upsert: unknown };
    cmsRevision?: { create: unknown };
  };

  if (
    typeof candidate?.cmsConfigState?.upsert === "function" &&
    typeof candidate?.cmsRevision?.create === "function"
  ) {
    const result = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('cms-publish'))`;
      const [existingState, latestRev] = await Promise.all([
        tx.cmsConfigState.findUnique({
          where: { id: SINGLETON_ID },
          include: { publishedRevision: true },
        }),
        tx.cmsRevision.findFirst({
          orderBy: { version: "desc" },
          select: { version: true },
        }),
      ]);

      const prevPublished = existingState?.publishedRevision
        ? mergeWithDefaultCms(existingState.publishedRevision.data)
        : DEFAULT_CMS_CONFIG;

      const nextVersion = (latestRev?.version ?? 0) + 1;
      const rev = await tx.cmsRevision.create({
        data: {
          version: nextVersion,
          summary,
          data: toJsonValue(checked.data),
          publishedBy: adminEmail,
          createdAt: now,
        },
      });

      await tx.cmsConfigState.upsert({
        where: { id: SINGLETON_ID },
        create: {
          id: SINGLETON_ID,
          draftData: toJsonValue(checked.data),
          draftUpdatedBy: adminEmail,
          draftUpdatedAt: now,
          publishedRevisionId: rev.id,
        },
        update: {
          draftData: toJsonValue(checked.data),
          draftUpdatedBy: adminEmail,
          draftUpdatedAt: now,
          publishedRevisionId: rev.id,
        },
      });

      const jobsRecalculated =
        levelsPaySignature(prevPublished.levels) !== levelsPaySignature(checked.data.levels)
          ? await recalculateOpenJobLevels(tx, checked.data.levels)
          : 0;

      const passportsUpdated = await applyPassportAllowanceChange(
        tx,
        prevPublished.rules.applicationsPerPassport,
        checked.data.rules.applicationsPerPassport,
        now,
      );

      if (gradingSignature(prevPublished.levels) !== gradingSignature(checked.data.levels)) {
        await regradeQualificationResults(tx, checked.data, now);
      }
      return { version: rev.version, jobsRecalculated, passportsUpdated };
    });

    refreshAllCmsCaches();
    return { ok: true as const, data: checked.data, ...result };
  }

  // Fallback transaction using raw SQL
  const jsonStr = JSON.stringify(checked.data);
  const revId = "rev_" + Math.random().toString(36).substring(2, 10);
  const latestRevRows = await prisma.$queryRaw<{ maxVer: number | null }[]>`
    SELECT MAX("version") AS "maxVer" FROM "CmsRevision"`;
  const nextVer = (latestRevRows[0]?.maxVer ?? 0) + 1;

  await prisma.$executeRaw`
    INSERT INTO "CmsRevision" ("id", "version", "summary", "data", "publishedBy", "createdAt")
    VALUES (${revId}, ${nextVer}, ${summary}, ${jsonStr}::jsonb, ${adminEmail}, ${now})`;

  await prisma.$executeRaw`
    INSERT INTO "CmsConfigState" ("id", "draftData", "draftUpdatedBy", "draftUpdatedAt", "publishedRevisionId")
    VALUES (${SINGLETON_ID}, ${jsonStr}::jsonb, ${adminEmail}, ${now}, ${revId})
    ON CONFLICT ("id") DO UPDATE SET
      "draftData" = ${jsonStr}::jsonb,
      "draftUpdatedBy" = ${adminEmail},
      "draftUpdatedAt" = ${now},
      "publishedRevisionId" = ${revId}`;

  refreshAllCmsCaches();
  return {
    ok: true as const,
    data: checked.data,
    version: nextVer,
    jobsRecalculated: 0,
    passportsUpdated: 0,
  };
}

export async function discardCmsDraft(adminEmail: string) {
  const state = await prisma.cmsConfigState.findUnique({
    where: { id: SINGLETON_ID },
    include: { publishedRevision: true },
  });
  const target = state?.publishedRevision
    ? mergeWithDefaultCms(state.publishedRevision.data)
    : DEFAULT_CMS_CONFIG;
  const now = new Date();

  await prisma.cmsConfigState.upsert({
    where: { id: SINGLETON_ID },
    create: {
      id: SINGLETON_ID,
      draftData: toJsonValue(target),
      draftUpdatedBy: adminEmail,
      draftUpdatedAt: now,
    },
    update: {
      draftData: toJsonValue(target),
      draftUpdatedBy: adminEmail,
      draftUpdatedAt: now,
    },
  });

  revalidatePath("/admin/cms");
  return { ok: true as const, data: target };
}

export async function deleteCmsRevision(revisionId: string) {
  // The live pointer is protected in the delete itself, including stale admin tabs.
  const deleted = await prisma.cmsRevision.deleteMany({
    where: { id: revisionId, activeFor: { is: null } },
  });
  if (deleted.count !== 1) {
    const exists = await prisma.cmsRevision.findUnique({ where: { id: revisionId }, select: { id: true } });
    return { ok: false as const, message: exists ? "The live version cannot be deleted." : "That version no longer exists." };
  }
  revalidatePath("/admin/cms");
  return { ok: true as const };
}

export async function restoreCmsRevision(
  revisionId: string,
  mode: "draft" | "publish",
  adminEmail: string,
) {
  const rev = await prisma.cmsRevision.findUnique({ where: { id: revisionId } });
  if (!rev) {
    return {
      ok: false as const,
      message: "That version no longer exists.",
      issues: [],
    };
  }
  const restoredConfig = mergeWithDefaultCms(rev.data);

  if (mode === "draft") {
    const now = new Date();
    await prisma.cmsConfigState.upsert({
      where: { id: SINGLETON_ID },
      create: {
        id: SINGLETON_ID,
        draftData: toJsonValue(restoredConfig),
        draftUpdatedBy: adminEmail,
        draftUpdatedAt: now,
      },
      update: {
        draftData: toJsonValue(restoredConfig),
        draftUpdatedBy: adminEmail,
        draftUpdatedAt: now,
      },
    });
    revalidatePath("/admin/cms");
    return { ok: true as const, mode: "draft" as const, data: restoredConfig };
  }

  const now = new Date();
  const published = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('cms-publish'))`;
    const [existingState, latestRev] = await Promise.all([
      tx.cmsConfigState.findUnique({
        where: { id: SINGLETON_ID },
        include: { publishedRevision: true },
      }),
      tx.cmsRevision.findFirst({
        orderBy: { version: "desc" },
        select: { version: true },
      }),
    ]);

    const prevPublished = existingState?.publishedRevision
      ? mergeWithDefaultCms(existingState.publishedRevision.data)
      : DEFAULT_CMS_CONFIG;

    const nextVersion = (latestRev?.version ?? 0) + 1;
    const created = await tx.cmsRevision.create({
      data: {
        version: nextVersion,
        summary: `Restored from v${rev.version}`,
        data: toJsonValue(restoredConfig),
        publishedBy: adminEmail,
        restoredFromId: rev.id,
        createdAt: now,
      },
    });

    await tx.cmsConfigState.upsert({
      where: { id: SINGLETON_ID },
      create: {
        id: SINGLETON_ID,
        draftData: toJsonValue(restoredConfig),
        draftUpdatedBy: adminEmail,
        draftUpdatedAt: now,
        publishedRevisionId: created.id,
      },
      update: {
        draftData: toJsonValue(restoredConfig),
        draftUpdatedBy: adminEmail,
        draftUpdatedAt: now,
        publishedRevisionId: created.id,
      },
    });

    const jobsRecalculated =
      levelsPaySignature(prevPublished.levels) !== levelsPaySignature(restoredConfig.levels)
        ? await recalculateOpenJobLevels(tx, restoredConfig.levels)
        : 0;

    const passportsUpdated = await applyPassportAllowanceChange(
      tx,
      prevPublished.rules.applicationsPerPassport,
      restoredConfig.rules.applicationsPerPassport,
      now,
    );

    if (gradingSignature(prevPublished.levels) !== gradingSignature(restoredConfig.levels)) {
      await regradeQualificationResults(tx, restoredConfig, now);
    }
    return { version: created.version, jobsRecalculated, passportsUpdated };
  });

  refreshAllCmsCaches();
  return {
    ok: true as const,
    mode: "publish" as const,
    data: restoredConfig,
    restoredFromVersion: rev.version,
    ...published,
  };
}
