import "server-only";
import { prisma } from "@/lib/db";

// One runner at a time across servers: a row in RateLimit holds the lease until it expires.
export async function takeLease(key: string, seconds: number): Promise<boolean> {
  const rows = await prisma.$queryRaw<{ key: string }[]>`
    INSERT INTO "RateLimit" ("key", "windowStart", "count")
    VALUES (${key}, timezone('utc', now()), 1)
    ON CONFLICT ("key") DO UPDATE SET "windowStart" = timezone('utc', now()), "count" = "RateLimit"."count" + 1
    WHERE "RateLimit"."windowStart" < timezone('utc', now()) - (${seconds}::int * interval '1 second')
    RETURNING "key"`;
  return rows.length === 1;
}

export async function releaseLease(key: string): Promise<void> {
  await prisma.$executeRaw`
    UPDATE "RateLimit" SET "windowStart" = TIMESTAMP '2000-01-01' WHERE "key" = ${key}`;
}
