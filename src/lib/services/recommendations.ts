import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { prisma, prismaRead } from "@/lib/db";
import type { SessionUser } from "@/lib/auth/session";
import { toJobCard, type JobCardData } from "@/lib/jobs/card";
import {
  buildSignals,
  canRecommend,
  explainMatch,
  roleTerms,
  type JobMatch,
  type MatchRow,
  type MatchSignals,
} from "@/lib/jobs/match";
import { JOB_CARD_SELECT } from "@/lib/services/job-card";
import { JOBS_CACHE_TAG, PUBLIC_JOB_WHERE } from "@/lib/services/job-scope";
import { tsQuerySql } from "@/lib/services/job-sql";
import { readExperiences } from "@/lib/validators/profile";

/** How many recent matching jobs are scored. Keeps each request bounded however big the board gets. */
const CANDIDATE_POOL = 500;
const MAX_LIMIT = 50;

export type RecommendedJob = { job: JobCardData; match: JobMatch };

export type Recommendations =
  | { state: "needs-profile" }
  | { state: "ready"; items: RecommendedJob[]; skills: string[]; roles: string[] };

/** Reads everything the recommender needs about one learner. Four indexed lookups. */
async function loadSignals(user: SessionUser): Promise<MatchSignals> {
  const now = new Date();
  const [profile, passport, applied] = await Promise.all([
    prisma.learnerProfile.findUnique({
      where: { userId: user.id },
      select: {
        skills: true,
        targetRole: true,
        targetRoles: true,
        experiences: true,
        totalExpYears: true,
        expectedCtc: true,
        workModes: true,
      },
    }),
    prisma.passport.findFirst({
      where: { userId: user.id, validTo: { gt: now }, booking: { level: { not: null } } },
      orderBy: [{ level: "desc" }, { validTo: "desc" }],
      select: { level: true, skills: true },
    }),
    prisma.application.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { jobId: true },
    }),
  ]);

  const experiences = readExperiences(profile?.experiences);
  const titles = [...experiences]
    .sort((a, b) => Number(b.current) - Number(a.current) || b.start.localeCompare(a.start))
    .map((e) => e.title);

  return buildSignals({
    profileSkills: profile?.skills ?? [],
    passportSkills: passport?.skills ?? [],
    targetRoles: profile?.targetRoles.length
      ? profile.targetRoles
      : profile?.targetRole
        ? [profile.targetRole]
        : [],
    experienceTitles: titles,
    totalExpYears: profile?.totalExpYears ?? null,
    careerStage: user.careerStage,
    passportLevel: passport?.level ?? null,
    expectedCtc: profile?.expectedCtc ?? null,
    workModes: profile?.workModes ?? [],
    city: user.city,
    appliedJobIds: applied.map((a) => a.jobId),
  });
}

function experienceSql(s: MatchSignals): { score: Prisma.Sql; fit: Prisma.Sql } {
  if (s.fresher) {
    return {
      fit: Prisma.sql`(c."fresher" OR c."expMin" = 0)`,
      score: Prisma.sql`CASE WHEN c."fresher" OR c."expMin" = 0 THEN 4 WHEN c."expMin" >= 2 THEN -5 ELSE 0 END
        + CASE WHEN c."type" = 'INTERNSHIP' THEN 1 ELSE 0 END`,
    };
  }
  if (s.years == null) return { fit: Prisma.sql`false`, score: Prisma.sql`0` };
  const y = s.years;
  return {
    fit: Prisma.sql`(${y} BETWEEN c."expMin" AND GREATEST(c."expMax", c."expMin"))`,
    score: Prisma.sql`CASE
        WHEN ${y} BETWEEN c."expMin" AND GREATEST(c."expMax", c."expMin") THEN 4
        WHEN ${y} < c."expMin" - 1 THEN -4
        WHEN c."expMax" > 0 AND ${y} > c."expMax" + 3 THEN -2
        ELSE 0 END`,
  };
}

function rankSql(s: MatchSignals, limit: number): Prisma.Sql {
  const anyTerm = tsQuerySql({ query: "", phrases: s.phrases, tokens: [] });
  const title = Prisma.sql`to_tsvector('english', c."title")`;
  const queryOf = (role: string) => {
    const expanded = roleTerms(role);
    return expanded ? tsQuerySql(expanded) : null;
  };
  // The first target role, in the learner's order, that the title matches.
  const targetCases = s.targetRoles.flatMap((role, i) => {
    const q = queryOf(role);
    return q ? [Prisma.sql`WHEN ${title} @@ ${q} THEN ${i}::int`] : [];
  });
  const targetIndex = targetCases.length
    ? Prisma.sql`(CASE ${Prisma.join(targetCases, " ")} ELSE NULL END)::int`
    : Prisma.sql`NULL::int`;
  const pastQueries = s.pastRoles.flatMap((role) => {
    const q = queryOf(role);
    return q ? [q] : [];
  });
  const pastMatch = pastQueries.length
    ? Prisma.sql`${title} @@ (${Prisma.join(pastQueries, " || ")})`
    : Prisma.sql`false`;
  const exp = experienceSql(s);
  const level = s.passportLevel;
  const levelOk = level == null ? Prisma.sql`NULL::boolean` : Prisma.sql`(${level} >= c."level")`;
  const levelScore =
    level == null ? Prisma.sql`0` : Prisma.sql`CASE WHEN ${level} >= c."level" THEN 2 ELSE -1 END`;
  const pay = Prisma.sql`COALESCE(c."salaryMax", c."salaryMin")`;
  const payOk = s.expectedCtc
    ? Prisma.sql`(c."type" <> 'INTERNSHIP' AND ${pay} >= ${s.expectedCtc})`
    : Prisma.sql`false`;
  const payScore = s.expectedCtc
    ? Prisma.sql`CASE WHEN c."type" = 'INTERNSHIP' OR ${pay} IS NULL THEN 0
        WHEN ${pay} >= ${s.expectedCtc} THEN 2
        WHEN ${pay} < ${Math.round(s.expectedCtc * 0.7)} THEN -3 ELSE 0 END`
    : Prisma.sql`0`;
  const modeScore = s.workModes.length
    ? Prisma.sql`CASE WHEN c."workMode"::text = ANY(${s.workModes}::text[]) THEN 1 ELSE -1 END`
    : Prisma.sql`0`;
  const cityScore = s.city
    ? Prisma.sql`CASE WHEN c."workMode" = 'REMOTE' OR lower(c."city") = lower(${s.city}) THEN 1 ELSE 0 END`
    : Prisma.sql`0`;

  return Prisma.sql`
    WITH candidates AS (
      SELECT c.*
      FROM "Job" c
      WHERE c."status" = 'PUBLISHED'
        AND c."audience" = 'PUBLIC'
        AND (c."deadline" IS NULL OR c."deadline" > now())
        AND c."id" <> ALL(${s.appliedJobIds}::text[])
        AND c."searchVector" @@ ${anyTerm}
      ORDER BY c."publishedAt" DESC
      LIMIT ${CANDIDATE_POOL}
    ),
    facts AS MATERIALIZED (
      SELECT c.*,
        ARRAY(SELECT sk FROM unnest(c."skills") sk WHERE lower(sk) = ANY(${s.skillKeys}::text[])) AS "matchedSkills",
        ${targetIndex} AS "targetRoleIndex",
        ${pastMatch} AS "pastRoleMatch",
        ${exp.fit} AS "expFit",
        ${levelOk} AS "levelOk",
        ${payOk} AS "payOk"
      FROM candidates c
    )
    SELECT c."id", c."matchedSkills", c."targetRoleIndex",
      (c."targetRoleIndex" IS NULL AND c."pastRoleMatch") AS "pastRoleMatch",
      c."expFit", c."levelOk", c."payOk",
      c."level" AS "jobLevel",
      (
        LEAST(cardinality(c."matchedSkills"), 5) * 3
        -- A role the learner asked for counts more than a job title they once had.
        + CASE WHEN c."targetRoleIndex" IS NOT NULL THEN 8
               WHEN c."pastRoleMatch" THEN 4 ELSE 0 END
        + ${exp.score}
        + ${levelScore}
        + ${payScore}
        + ${modeScore}
        + ${cityScore}
        + CASE WHEN c."publishedAt" > now() - interval '7 days' THEN 1 ELSE 0 END
      )::int AS "score"
    FROM facts c
    WHERE cardinality(c."matchedSkills") > 0 OR c."targetRoleIndex" IS NOT NULL OR c."pastRoleMatch"
    ORDER BY "score" DESC, c."publishedAt" DESC, c."id" DESC
    LIMIT ${limit}`;
}

/** Ranks jobs for one set of signals. Cached by its inputs, so a profile edit is a new key. */
async function rankJobs(signals: MatchSignals, limit: number): Promise<RecommendedJob[]> {
  "use cache";
  cacheTag(JOBS_CACHE_TAG);
  cacheLife("minutes");

  const rows = await prismaRead.$queryRaw<MatchRow[]>(rankSql(signals, limit));
  if (rows.length === 0) return [];

  const jobs = await prismaRead.job.findMany({
    where: { id: { in: rows.map((r) => r.id) } },
    select: JOB_CARD_SELECT,
  });
  const byId = new Map(jobs.map((j) => [j.id, j]));
  const now = Date.now();

  return rows.flatMap((row) => {
    const job = byId.get(row.id);
    return job ? [{ job: toJobCard(job, now), match: explainMatch(row, signals) }] : [];
  });
}

export async function getRecommendations(user: SessionUser, limit = 20): Promise<Recommendations> {
  const signals = await loadSignals(user);
  if (!canRecommend(signals)) return { state: "needs-profile" };
  const items = await rankJobs(signals, Math.min(Math.max(limit, 1), MAX_LIMIT));
  return { state: "ready", items, skills: signals.skills, roles: signals.targetRoles };
}

/**
 * Every other open job, newest first, for the list below the matches on /for-you.
 * `exclude` is the matched jobs already shown above it.
 */
export async function listOtherJobs(
  exclude: string[],
  limit: number,
): Promise<{ items: JobCardData[]; hasMore: boolean }> {
  "use cache";
  cacheTag(JOBS_CACHE_TAG);
  cacheLife("minutes");

  const rows = await prismaRead.job.findMany({
    where: { ...PUBLIC_JOB_WHERE, id: { notIn: exclude } },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    select: JOB_CARD_SELECT,
  });
  const now = Date.now();
  return {
    items: rows.slice(0, limit).map((row) => toJobCard(row, now)),
    hasMore: rows.length > limit,
  };
}
