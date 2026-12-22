import "server-only";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "@/lib/env";

function createClient(connectionString: string) {
  const adapter = new PrismaPg({ connectionString, max: env.DB_POOL_MAX });
  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaRead?: PrismaClient;
};

function hasCmsModels(client: PrismaClient | undefined): client is PrismaClient {
  if (!client) return false;
  // A client kept from before `prisma generate` lacks the newest models; make a new one.
  const candidate = client as unknown as {
    cmsConfigState?: { findUnique?: unknown };
    cmsRevision?: { findMany?: unknown };
    applicationStatusEvent?: { findMany?: unknown };
    qualificationSchedule?: { findMany?: unknown };
    adminJobDraft?: { findMany?: unknown };
    job?: { fields?: { slug?: unknown } };
  };
  return (
    typeof candidate.cmsConfigState?.findUnique === "function" &&
    typeof candidate.cmsRevision?.findMany === "function" &&
    typeof candidate.applicationStatusEvent?.findMany === "function" &&
    typeof candidate.qualificationSchedule?.findMany === "function" &&
    typeof candidate.adminJobDraft?.findMany === "function" &&
    candidate.job?.fields?.slug != null
  );
}

const cachedPrimary = hasCmsModels(globalForPrisma.prisma) ? globalForPrisma.prisma : undefined;
const cachedRead = hasCmsModels(globalForPrisma.prismaRead)
  ? globalForPrisma.prismaRead
  : undefined;

export const prisma = cachedPrimary ?? createClient(env.DATABASE_URL);

export const prismaRead =
  cachedRead ?? (env.DATABASE_READ_URL ? createClient(env.DATABASE_READ_URL) : prisma);

if (env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.prismaRead = prismaRead;
}
