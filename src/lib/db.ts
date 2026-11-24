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

export const prisma = globalForPrisma.prisma ?? createClient(env.DATABASE_URL);

export const prismaRead =
  globalForPrisma.prismaRead ??
  (env.DATABASE_READ_URL ? createClient(env.DATABASE_READ_URL) : prisma);

if (env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.prismaRead = prismaRead;
}
