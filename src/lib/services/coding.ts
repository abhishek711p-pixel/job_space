import "server-only";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { syncStudents, type LineupxConfig } from "@/lib/lineupx/client";
import { CODING_SITES, readStoredLinks, type CodingLinks } from "@/lib/lineupx/links";
import { nextStep, readStoredResult, type StoredCodingResult } from "@/lib/lineupx/outcome";
import type { Prisma } from "@/generated/prisma/client";
import { releaseLease, takeLease } from "@/lib/lease";

const LEASE = "lease:lineupx-coding-sync";
// LineupX: one batch of up to 20 at a time, at least 2 s apart.
const BATCH = 20;
const GAP_MS = 2100;

export function lineupxConfig(): LineupxConfig | null {
  if (!env.LINEUPX_SSO_KEY) return null;
  return {
    baseUrl: env.LINEUPX_API_URL,
    key: env.LINEUPX_SSO_KEY,
    agencyId: env.LINEUPX_AGENCY_ID,
  };
}

type CodingState = {
  links: CodingLinks;
  result: StoredCodingResult | null;
  score: number | null;
  syncedAt: Date | null;
  queued: boolean;
};

export async function getCodingState(userId: string): Promise<CodingState> {
  const p = await prisma.learnerProfile.findUnique({
    where: { userId },
    select: {
      codingLinks: true,
      codingResult: true,
      codingScore: true,
      codingSyncedAt: true,
      codingQueued: true,
    },
  });
  return {
    links: readStoredLinks(p?.codingLinks),
    result: readStoredResult(p?.codingResult),
    score: p?.codingScore ?? null,
    syncedAt: p?.codingSyncedAt ?? null,
    queued: p?.codingQueued ?? false,
  };
}

export async function saveCodingLinks(userId: string, usernames: CodingLinks): Promise<void> {
  const previous = (await getCodingState(userId)).links;
  const links: CodingLinks = {};
  for (const site of CODING_SITES) {
    const now = usernames[site] ?? "";
    if (now) links[site] = now;
    else if (previous[site] !== undefined) links[site] = "";
  }
  const data = {
    codingLinks: links as Prisma.InputJsonValue,
    codingQueued: true,
    codingNextTryAt: null,
  };
  await prisma.learnerProfile.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });
}

export type SyncRun = {
  status: "done" | "busy" | "off" | "waiting" | "auth" | "bad";
  sent: number;
  batches: number;
  message?: string;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function runCodingSync({ maxMs = 55_000 }: { maxMs?: number } = {}): Promise<SyncRun> {
  const cfg = lineupxConfig();
  if (!cfg) return { status: "off", sent: 0, batches: 0, message: "LINEUPX_SSO_KEY is not set" };
  if (!(await takeLease(LEASE, 6 * 60))) return { status: "busy", sent: 0, batches: 0 };

  const started = Date.now();
  let sent = 0;
  let batches = 0;
  try {
    while (Date.now() - started < Math.max(0, maxMs - 52_000) || batches === 0) {
      const now = new Date();
      const queue = await prisma.learnerProfile.findMany({
        where: {
          codingQueued: true,
          OR: [{ codingNextTryAt: null }, { codingNextTryAt: { lte: now } }],
        },
        orderBy: { updatedAt: "asc" },
        take: BATCH,
        select: {
          userId: true,
          codingLinks: true,
          codingResult: true,
          user: { select: { email: true, emailVerifiedAt: true } },
        },
      });
      if (queue.length === 0) break;

      const ready: typeof queue = [];
      const seen = new Set<string>();
      for (const row of queue) {
        const email = row.user.email?.toLowerCase();
        if (!email || !row.user.emailVerifiedAt || seen.has(email)) {
          await prisma.learnerProfile.update({
            where: { userId: row.userId },
            data: {
              codingQueued: false,
              codingResult: {
                status: email ? "email_unverified" : "no_email",
                profiles: {},
                errors: {},
                message: "",
                tries: 0,
                at: now.toISOString(),
              } satisfies StoredCodingResult,
            },
          });
          continue;
        }
        seen.add(email);
        ready.push(row);
      }
      if (ready.length === 0) continue;

      if (batches > 0) await sleep(GAP_MS);
      const answer = await syncStudents(
        cfg,
        ready.map((r) => ({
          email: r.user.email!.toLowerCase(),
          links: readStoredLinks(r.codingLinks),
        })),
      );
      batches += 1;

      if (answer.kind === "retry") {
        const at = new Date(Date.now() + answer.afterSeconds * 1000);
        await prisma.learnerProfile.updateMany({
          where: { userId: { in: ready.map((r) => r.userId) } },
          data: { codingNextTryAt: at },
        });
        return { status: "waiting", sent, batches, message: answer.message };
      }
      if (answer.kind === "auth") {
        console.error("[lineupx] key refused:", answer.message);
        return { status: "auth", sent, batches, message: answer.message };
      }
      if (answer.kind === "bad") {
        console.error("[lineupx] request refused:", answer.message);
        await prisma.learnerProfile.updateMany({
          where: { userId: { in: ready.map((r) => r.userId) } },
          data: { codingQueued: false },
        });
        continue;
      }

      const byEmail = new Map(answer.results.map((r) => [r.email, r]));
      const at = new Date();
      for (const row of ready) {
        const r = byEmail.get(row.user.email!.toLowerCase());
        if (!r) continue;
        const step = nextStep(r, readStoredResult(row.codingResult)?.tries ?? 0, at);
        await prisma.learnerProfile.update({
          where: { userId: row.userId },
          data: {
            codingResult: step.result as unknown as Prisma.InputJsonValue,
            codingQueued: step.queued,
            codingNextTryAt: step.nextTryAt,
            ...(step.score !== null ? { codingScore: step.score, codingSyncedAt: at } : {}),
          },
        });
        sent += 1;
      }
    }
    return { status: "done", sent, batches };
  } finally {
    await releaseLease(LEASE);
  }
}

export async function codingQueueSize(): Promise<number> {
  return prisma.learnerProfile.count({ where: { codingQueued: true } });
}
