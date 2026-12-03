import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prismaRead } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { toJobCard, type JobCardData } from "@/lib/jobs/card";
import { COUNT_CAP } from "@/lib/pagination";
import { JOB_CARD_SELECT } from "@/lib/services/job-card";
import { JOBS_CACHE_TAG } from "@/lib/services/job-scope";
import { jobFilterSql } from "@/lib/services/job-sql";
import {
  normalizeTopSearch,
  prefixTerm,
  TOP_SEARCH_LIMIT,
  weightsForQuery,
  type FieldWeights,
} from "@/lib/search/top-search";
import type { JobQuery } from "@/lib/validators/job";

/**
 * How many of the newest matches each branch hands to the ranking step. Ranking
 * then picks the best 5 of these. Keeps one-letter searches cheap on a large table.
 */
const CANDIDATES_PER_BRANCH = 500;

/** Filters from the search box (city, experience, job type), same rules as /jobs. */
export type TopSearchFilters = Pick<JobQuery, "location" | "experience" | "type">;

export type TopSearchResult = {
  query: string;
  total: number;
  totalIsCapped: boolean;
  data: JobCardData[];
};

/** Every word must match the start of a word in the job, in any order. */
function prefixQuerySql(tokens: string[], weights: FieldWeights): Prisma.Sql {
  const perWord = tokens.map((token) => {
    const term = prefixTerm(token, weights);
    // "english" matches stemmed words (developer -> develop); "simple" keeps
    // stop words such as "a" or "it" searchable as prefixes.
    return Prisma.sql`(to_tsquery('english', ${term}) || to_tsquery('simple', ${term}))`;
  });
  return Prisma.sql`(${Prisma.join(perWord, " && ")})`;
}

export async function searchTopJobs(
  raw: string,
  filters: TopSearchFilters,
): Promise<TopSearchResult | null> {
  const input = normalizeTopSearch(raw);
  if (!input) return null;
  return searchTopJobsCached(
    input.query,
    filters.location ?? "",
    filters.experience ?? "",
    filters.type ?? "",
  );
}

async function searchTopJobsCached(
  query: string,
  location: string,
  experience: string,
  type: string,
): Promise<TopSearchResult> {
  "use cache";
  cacheTag(JOBS_CACHE_TAG);
  cacheLife("minutes");

  const input = normalizeTopSearch(query)!;
  const { tokens } = input;
  const q = input.query;

  const base = Prisma.sql`${jobFilterSql(
    {
      location: location || undefined,
      experience: (experience || undefined) as JobQuery["experience"],
      type: (type || undefined) as JobQuery["type"],
      page: 1,
      limit: TOP_SEARCH_LIMIT,
    },
    null,
    "recent",
  )} AND (j."deadline" IS NULL OR j."deadline" > now())`;

  const anyField = prefixQuerySql(tokens, weightsForQuery(q));
  const titleOnly = prefixQuerySql(tokens, "A");
  // Mid-word and typo matches on the title ("stack" in "Fullstack", "devloper").
  // Trigram matching needs 3+ characters to be useful and indexed.
  const fuzzyTitle =
    q.length >= 3
      ? Prisma.sql`(j."title" ILIKE ${`%${q}%`} OR j."title" % ${q})`
      : Prisma.sql`false`;

  const newest = Prisma.sql`ORDER BY j."publishedAt" DESC, j."id" DESC LIMIT ${CANDIDATES_PER_BRANCH}`;
  const wordStart = `\\m${q}`;
  const startsWith = `${q}%`;

  // Title tiers are 200 apart and every other signal together stays under 100,
  // so a better title match always wins: exact title, then title starting with the
  // query, then a title word starting with it, then any title match. Within a tier,
  // skills, company, category, city and full text decide.
  const score = Prisma.sql`(
    CASE
      WHEN lower(j."title") = ${q} THEN 1000
      WHEN lower(j."title") LIKE ${startsWith} THEN 800
      WHEN lower(j."title") ~ ${wordStart} THEN 600
      WHEN j."searchVector" @@ ${titleOnly} THEN 400
      WHEN strpos(lower(j."title"), ${q}) > 0 THEN 200
      ELSE 0
    END
    + CASE
      WHEN EXISTS (SELECT 1 FROM unnest(j."skills" || j."tools") s WHERE lower(s) = ${q}) THEN 25
      WHEN EXISTS (
        SELECT 1 FROM unnest(j."skills" || j."tools") s
        WHERE lower(s) LIKE ${startsWith} OR lower(s) ~ ${wordStart}
      ) THEN 18
      ELSE 0
    END
    + CASE WHEN lower(co."name") LIKE ${startsWith} THEN 15
           WHEN lower(co."name") ~ ${wordStart} THEN 10 ELSE 0 END
    + CASE WHEN lower(ca."name") ~ ${wordStart} THEN 12 ELSE 0 END
    + CASE WHEN lower(j."city") LIKE ${startsWith} THEN 6 ELSE 0 END
    + LEAST(COALESCE(ts_rank_cd(j."searchVector", ${anyField}), 0), 1) * 10
    + similarity(lower(j."title"), ${q}) * 10
  )`;

  const [ranked, counted] = await Promise.all([
    prismaRead.$queryRaw<{ id: string }[]>`
      WITH candidates AS (
        (SELECT j."id" FROM "Job" j WHERE ${base} AND j."searchVector" @@ ${titleOnly} ${newest})
        UNION
        (SELECT j."id" FROM "Job" j WHERE ${base} AND j."searchVector" @@ ${anyField} ${newest})
        UNION
        (SELECT j."id" FROM "Job" j WHERE ${base} AND ${fuzzyTitle} ${newest})
      )
      SELECT j."id"
      FROM candidates c
      JOIN "Job" j ON j."id" = c."id"
      JOIN "Company" co ON co."id" = j."companyId"
      JOIN "Category" ca ON ca."id" = j."categoryId"
      ORDER BY ${score} DESC, j."publishedAt" DESC, j."id" DESC
      LIMIT ${TOP_SEARCH_LIMIT}`,
    prismaRead.$queryRaw<{ count: number }[]>`
      SELECT count(*)::int AS count FROM (
        SELECT 1 FROM "Job" j
        WHERE ${base} AND (j."searchVector" @@ ${anyField} OR ${fuzzyTitle})
        LIMIT ${COUNT_CAP + 1}
      ) AS matched`,
  ]);

  const ids = ranked.map((r) => r.id);
  const rows = ids.length
    ? await prismaRead.job.findMany({ where: { id: { in: ids } }, select: JOB_CARD_SELECT })
    : [];
  const now = Date.now();
  const byId = new Map(rows.map((row) => [row.id, row]));
  const data = ids.flatMap((id) => {
    const row = byId.get(id);
    return row ? [toJobCard(row, now)] : [];
  });

  const total = counted[0]?.count ?? 0;
  return {
    query: q,
    total: Math.min(total, COUNT_CAP),
    totalIsCapped: total > COUNT_CAP,
    data,
  };
}
