"use server";

import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth/session";

/**
 * Ids of the jobs the signed-in learner has applied to, so job cards can say
 * "Applied". Job lists are cached for everyone, so this is read separately.
 * Null for a guest.
 */
export async function getAppliedJobIdsAction(): Promise<string[] | null> {
  const user = await getSessionUser();
  if (!user) return null;
  const rows = await prisma.application.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 500,
    select: { jobId: true },
  });
  return rows.map((r) => r.jobId);
}
