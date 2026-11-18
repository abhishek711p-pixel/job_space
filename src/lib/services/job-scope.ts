import "server-only";
import type { Prisma } from "@/generated/prisma/client";

export const JOBS_CACHE_TAG = "jobs";

export const PUBLIC_JOB_WHERE = {
  status: "PUBLISHED",
  audience: "PUBLIC",
} as const satisfies Prisma.JobWhereInput;
