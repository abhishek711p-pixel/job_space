import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prismaRead } from "@/lib/db";
import type { JobTypeValue, WorkModeValue } from "@/lib/constants";
import { expandForSimilarity, expandQuery } from "@/lib/search/smart-search";
import { PUBLIC_JOB_WHERE } from "@/lib/services/job-scope";
import { tsQuerySql } from "@/lib/services/job-sql";

/**
 * Similar jobs = A (profile score) + B (title text match), ranked in Postgres.
 *
 * Score for each candidate:
 *   shared skills x3, title text match x4, same category +2, same job type +2,
 *   same city (or both remote) +1, same passport level +1.
 * When a signed in user is passed as `viewer`, their own skills, city, remote
 * preference and experience are added on top, so results get personal.
 *
 * Candidates come from the full text index (any title term or skill matches),
 * newest 300 only, so this stays fast with millions of jobs. If fewer than
 * `limit` match, newest jobs from the same category fill the gap.
 */

export type SimilarSourceJob = {
  id: string;
  title: string;
  skills: string[];
  categoryId: string;
  type: JobTypeValue;
  workMode: WorkModeValue;
  city: string;
  level: number;
};

/** Signed in user's profile. Not used until login exists; guests get the job based ranking. */
export type ViewerProfile = {
  skills: string[];
  city?: string | null;
  prefersRemote?: boolean;
  /** 0 means fresher. */
  experienceYears?: number | null;
};

const CANDIDATE_POOL = 300;
export const SIMILAR_LIMIT = 3;

function lowerKeys(values: string[]): string[] {
  return values.map((v) => v.trim().toLowerCase()).filter(Boolean);
}

function sharedSkillsSql(keys: string[]): Prisma.Sql {
  return Prisma.sql`(SELECT count(*) FROM unnest(c."skills") s WHERE lower(s) = ANY(${keys}::text[]))`;
}

function viewerScoreSql(viewer: ViewerProfile): Prisma.Sql {
  const parts: Prisma.Sql[] = [];
  const keys = lowerKeys(viewer.skills);
  if (keys.length) parts.push(Prisma.sql`${sharedSkillsSql(keys)} * 2`);
  if (viewer.prefersRemote)
    parts.push(Prisma.sql`CASE WHEN c."workMode" = 'REMOTE' THEN 1 ELSE 0 END`);
  if (viewer.city) {
    parts.push(Prisma.sql`CASE WHEN lower(c."city") = lower(${viewer.city}) THEN 1 ELSE 0 END`);
  }
  if (viewer.experienceYears != null) {
    const years = viewer.experienceYears;
    parts.push(
      years === 0
        ? Prisma.sql`CASE WHEN c."fresher" THEN 2 ELSE 0 END`
        : Prisma.sql`CASE WHEN ${years} BETWEEN c."expMin" AND c."expMax" THEN 2 ELSE 0 END`,
    );
  }
  return parts.length ? Prisma.join(parts, " + ") : Prisma.sql`0`;
}

export async function findSimilarJobIds(
  job: SimilarSourceJob,
  viewer?: ViewerProfile,
  limit = SIMILAR_LIMIT,
): Promise<string[]> {
  const terms = expandForSimilarity(job.title, job.skills);
  let ids: string[] = [];

  if (terms.phrases.length > 0) {
    const anyTerm = tsQuerySql(terms);
    const titleQuery = tsQuerySql(expandQuery(job.title) ?? terms);
    const sameLocation =
      job.workMode === "REMOTE"
        ? Prisma.sql`c."workMode" = 'REMOTE'`
        : Prisma.sql`lower(c."city") = lower(${job.city})`;

    const rows = await prismaRead.$queryRaw<{ id: string }[]>`
      WITH candidates AS (
        SELECT c."id", c."skills", c."categoryId", c."type", c."workMode", c."city", c."level",
               c."expMin", c."expMax", c."fresher", c."publishedAt", c."searchVector"
        FROM "Job" c
        WHERE c."status" = 'PUBLISHED'
          AND c."audience" = 'PUBLIC'
          AND c."id" <> ${job.id}
          AND c."searchVector" @@ ${anyTerm}
        ORDER BY c."publishedAt" DESC
        LIMIT ${CANDIDATE_POOL}
      )
      SELECT c."id" FROM candidates c
      ORDER BY (
        ${sharedSkillsSql(lowerKeys(job.skills))} * 3
        + COALESCE(ts_rank_cd(c."searchVector", ${titleQuery}), 0) * 4
        + CASE WHEN c."categoryId" = ${job.categoryId} THEN 2 ELSE 0 END
        + CASE WHEN c."type" = CAST(${job.type} AS "JobType") THEN 2 ELSE 0 END
        + CASE WHEN ${sameLocation} THEN 1 ELSE 0 END
        + CASE WHEN c."level" = ${job.level} THEN 1 ELSE 0 END
        + ${viewer ? viewerScoreSql(viewer) : Prisma.sql`0`}
      ) DESC, c."publishedAt" DESC, c."id" DESC
      LIMIT ${limit}`;
    ids = rows.map((r) => r.id);
  }

  if (ids.length < limit) {
    const filler = await prismaRead.job.findMany({
      where: { ...PUBLIC_JOB_WHERE, categoryId: job.categoryId, id: { notIn: [job.id, ...ids] } },
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      take: limit - ids.length,
      select: { id: true },
    });
    ids = [...ids, ...filler.map((f) => f.id)];
  }

  return ids;
}
