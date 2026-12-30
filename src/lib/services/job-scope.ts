import "server-only";
import { Prisma } from "@/generated/prisma/client";

export const JOBS_CACHE_TAG = "jobs";

export const PUBLIC_JOB_WHERE = {
  status: "PUBLISHED",
  audience: "PUBLIC",
  NOT: { slug: "kldn", title: "Job Testing", summary: "Only testing" },
} as const satisfies Prisma.JobWhereInput;

// Exclude the confirmed fixture without hiding unrelated listings in its category.
export function publicJobSql(alias: "j" | "c") {
  const job = Prisma.raw(alias);
  const fixture = PUBLIC_JOB_WHERE.NOT;
  return Prisma.sql`
    ${job}."status" = 'PUBLISHED' AND ${job}."audience" = 'PUBLIC'
    AND NOT (${job}."slug" = ${fixture.slug} AND ${job}."title" = ${fixture.title} AND ${job}."summary" = ${fixture.summary})
    AND (${job}."deadline" IS NULL OR ${job}."deadline" > now())`;
}
