import "server-only";
import { Prisma } from "@/generated/prisma/client";
import type { JobSortValue } from "@/lib/constants";
import type { FeedCursor } from "@/lib/pagination";
import type { ExpandedQuery } from "@/lib/search/smart-search";
import type { JobQuery } from "@/lib/validators/job";

/**
 * SQL building blocks for the public job feed and search.
 * Every value goes in as a bound parameter; Prisma.raw is only used for fixed operators.
 * Table alias is always `j` ("Job").
 */

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (m) => `\\${m}`);
}

/** Any related phrase matches, or all meaningful words together. Uses the GIN index on searchVector. */
export function tsQuerySql(expanded: ExpandedQuery): Prisma.Sql {
  const parts = expanded.phrases.map(
    (phrase) => Prisma.sql`phraseto_tsquery('english', ${phrase})`,
  );
  if (expanded.tokens.length > 1) {
    parts.push(Prisma.sql`plainto_tsquery('english', ${expanded.tokens.join(" ")})`);
  }
  return Prisma.sql`(${Prisma.join(parts, " || ")})`;
}

/** Filters shared by the page query and the count query. No cursor here. */
export function jobFilterSql(
  query: JobQuery,
  expanded: ExpandedQuery | null,
  sort: JobSortValue,
): Prisma.Sql {
  const conditions: Prisma.Sql[] = [
    Prisma.sql`j."status" = 'PUBLISHED'`,
    Prisma.sql`j."audience" = 'PUBLIC'`,
  ];

  if (expanded) {
    // Full text match, or a close title match for typos ("frontned" -> "Frontend").
    conditions.push(
      Prisma.sql`(j."searchVector" @@ ${tsQuerySql(expanded)} OR j."title" % ${expanded.query})`,
    );
  }

  if (query.location) {
    const location = query.location.trim();
    const lower = location.toLowerCase();
    if (lower === "remote") conditions.push(Prisma.sql`j."workMode" = 'REMOTE'`);
    else if (lower !== "anywhere") {
      conditions.push(Prisma.sql`j."city" ILIKE ${`%${escapeLike(location)}%`}`);
    }
  }

  if (query.experience === "fresher") {
    conditions.push(Prisma.sql`j."fresher" = true`);
  } else if (query.experience) {
    const [min, max] =
      query.experience === "5+" ? [5, 99] : query.experience.split("-").map(Number);
    conditions.push(Prisma.sql`j."expMin" <= ${max} AND j."expMax" >= ${min}`);
  }

  if (query.type) conditions.push(Prisma.sql`j."type" = CAST(${query.type} AS "JobType")`);
  if (query.workMode) {
    conditions.push(Prisma.sql`j."workMode" = CAST(${query.workMode} AS "WorkMode")`);
  }
  if (query.category) {
    conditions.push(
      Prisma.sql`j."categoryId" = (SELECT c."id" FROM "Category" c WHERE c."slug" = ${query.category})`,
    );
  }
  if (query.minSalary) {
    conditions.push(Prisma.sql`COALESCE(j."salaryMax", j."salaryMin") >= ${query.minSalary}`);
  }
  if (sort === "salary_asc" || sort === "salary_desc") {
    conditions.push(Prisma.sql`j."salaryMin" IS NOT NULL`);
  }

  return Prisma.join(conditions, " AND ");
}

/** Rows strictly after the cursor, in the direction of the sort. */
export function keysetSql(sort: "recent" | "oldest", cursor: FeedCursor): Prisma.Sql {
  const op = Prisma.raw(sort === "recent" ? "<" : ">");
  return Prisma.sql`(j."publishedAt", j."id") ${op} (CAST(${cursor.publishedAt.toISOString()} AS timestamptz) AT TIME ZONE 'UTC', ${cursor.id})`;
}

function relevanceSql(expanded: ExpandedQuery): Prisma.Sql {
  return Prisma.sql`(
    COALESCE(ts_rank_cd(j."searchVector", ${tsQuerySql(expanded)}), 0)
    + similarity(j."title", ${expanded.query}) * 2
    + CASE WHEN lower(j."title") = ${expanded.query} THEN 5 ELSE 0 END
  )`;
}

export function orderBySql(sort: JobSortValue, expanded: ExpandedQuery | null): Prisma.Sql {
  switch (sort) {
    case "relevance":
      return expanded
        ? Prisma.sql`${relevanceSql(expanded)} DESC, j."publishedAt" DESC, j."id" DESC`
        : Prisma.sql`j."publishedAt" DESC, j."id" DESC`;
    case "oldest":
      return Prisma.sql`j."publishedAt" ASC, j."id" ASC`;
    case "salary_asc":
      return Prisma.sql`j."salaryMin" ASC NULLS LAST, j."publishedAt" DESC, j."id" DESC`;
    case "salary_desc":
      return Prisma.sql`j."salaryMax" DESC NULLS LAST, j."publishedAt" DESC, j."id" DESC`;
    default:
      return Prisma.sql`j."publishedAt" DESC, j."id" DESC`;
  }
}
