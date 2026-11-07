"use server";

import { prisma, prismaRead } from "@/lib/db";
import { getSessionUser } from "@/lib/auth/session";
import { toJobCard, type JobCardData } from "@/lib/jobs/card";
import { JOB_CARD_SELECT } from "@/lib/services/job-card";
import { PUBLIC_JOB_WHERE } from "@/lib/services/job-scope";

const MAX_SAVED = 200;
const ID = /^[a-z0-9]{20,32}$/;

function cleanIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const ids = raw.filter((v): v is string => typeof v === "string" && ID.test(v));
  return [...new Set(ids)].slice(0, MAX_SAVED);
}

/**
 * Merges this browser's saved jobs into the account and returns the account's
 * list, newest first. Returns null for guests, who keep theirs in the browser.
 */
export async function syncSavedJobsAction(localIds: string[]): Promise<string[] | null> {
  const user = await getSessionUser();
  if (!user) return null;

  const ids = cleanIds(localIds);
  if (ids.length > 0) {
    const existing = await prisma.job.findMany({
      where: { id: { in: ids } },
      select: { id: true },
    });
    if (existing.length > 0) {
      await prisma.savedJob.createMany({
        data: existing.map((j) => ({ userId: user.id, jobId: j.id })),
        skipDuplicates: true,
      });
    }
  }

  const rows = await prisma.savedJob.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: MAX_SAVED,
    select: { jobId: true },
  });
  return rows.map((r) => r.jobId);
}

/** Saves or unsaves one job on the account. Guests get { signedIn: false }. */
export async function setSavedJobAction(
  jobId: string,
  saved: boolean,
): Promise<{ signedIn: boolean }> {
  const user = await getSessionUser();
  if (!user) return { signedIn: false };
  if (typeof jobId !== "string" || !ID.test(jobId)) return { signedIn: true };

  if (saved) {
    const job = await prisma.job.findUnique({ where: { id: jobId }, select: { id: true } });
    if (job) {
      await prisma.savedJob.upsert({
        where: { userId_jobId: { userId: user.id, jobId } },
        create: { userId: user.id, jobId },
        update: {},
      });
    }
  } else {
    await prisma.savedJob.deleteMany({ where: { userId: user.id, jobId } });
  }
  return { signedIn: true };
}

/** Cards for saved ids, in the same order. Jobs that closed come back as closedIds. */
export async function getSavedJobCardsAction(
  ids: string[],
): Promise<{ cards: JobCardData[]; closedIds: string[] }> {
  const clean = cleanIds(ids);
  if (clean.length === 0) return { cards: [], closedIds: [] };

  const rows = await prismaRead.job.findMany({
    where: { id: { in: clean }, ...PUBLIC_JOB_WHERE },
    select: JOB_CARD_SELECT,
  });
  const byId = new Map(rows.map((r) => [r.id, r]));
  const now = Date.now();
  const cards: JobCardData[] = [];
  const closedIds: string[] = [];
  for (const id of clean) {
    const row = byId.get(id);
    if (row) cards.push(toJobCard(row, now));
    else closedIds.push(id);
  }
  return { cards, closedIds };
}
