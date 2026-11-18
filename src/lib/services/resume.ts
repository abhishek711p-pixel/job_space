import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import {
  deletePrivateFile,
  getPrivateFile,
  putPrivateFile,
  resumeKey,
  s3Enabled,
} from "@/lib/storage";

/*
 * Resumes. Every upload is its own ResumeFile row that never changes, so:
 * - the profile's "current resume" is just a pointer (LearnerProfile.resumeFileId),
 * - an application keeps a pointer to the exact file it was sent with,
 * - replacing the resume never touches a file an employer already has.
 * A replaced file is deleted only once no application uses it.
 */

export type ResumeFileInfo = { id: string; name: string; mime: string; createdAt: Date };

type NewFile = { bytes: Uint8Array; mime: string; name: string };

/** Same lock as submitting an application, so a replace and an apply never cross. */
function lockUser(tx: Prisma.TransactionClient, userId: string) {
  return tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`apply:${userId}`}))`;
}

/** Stores the bytes (S3 on AWS, Postgres locally) and returns the new row's id. */
async function storeFile(
  userId: string,
  file: NewFile,
): Promise<{ id: string; key: string | null }> {
  if (s3Enabled) {
    const key = resumeKey(userId, file.name.split(".").pop() ?? "pdf");
    await putPrivateFile(key, file.bytes, file.mime);
    const row = await prisma.resumeFile.create({
      data: { userId, key, mime: file.mime, name: file.name, size: file.bytes.byteLength },
      select: { id: true },
    });
    return { id: row.id, key };
  }
  const row = await prisma.resumeFile.create({
    data: {
      userId,
      data: new Uint8Array(file.bytes),
      mime: file.mime,
      name: file.name,
      size: file.bytes.byteLength,
    },
    select: { id: true },
  });
  return { id: row.id, key: null };
}

/**
 * Makes a new upload the learner's current resume. `extra` can update other profile
 * fields in the same transaction (the resume reader fills the profile this way).
 * The previous file is removed only when no application points at it.
 */
export async function setCurrentResume(
  userId: string,
  file: NewFile,
  extra: Omit<Prisma.LearnerProfileUncheckedCreateInput, "userId" | "resumeFileId"> = {},
): Promise<void> {
  const stored = await storeFile(userId, file);

  let orphanKey: string | null = null;
  try {
    orphanKey = await prisma.$transaction(async (tx) => {
      await lockUser(tx, userId);
      const before = await tx.learnerProfile.findUnique({
        where: { userId },
        select: { resumeFileId: true },
      });
      await tx.learnerProfile.upsert({
        where: { userId },
        create: { userId, ...extra, resumeFileId: stored.id },
        update: { ...extra, resumeFileId: stored.id },
      });

      const oldId = before?.resumeFileId;
      if (!oldId || oldId === stored.id) return null;
      const used = await tx.application.count({ where: { resumeFileId: oldId } });
      if (used > 0) return null;
      const old = await tx.resumeFile.delete({ where: { id: oldId }, select: { key: true } });
      return old.key;
    });
  } catch (err) {
    // The profile still points at the old file; drop the one we just stored.
    await prisma.resumeFile.delete({ where: { id: stored.id } }).catch(() => undefined);
    if (stored.key) await deletePrivateFile(stored.key).catch(() => undefined);
    throw err;
  }

  // Outside the transaction: a failed delete only leaves an unused object in S3.
  if (orphanKey) await deletePrivateFile(orphanKey).catch(() => undefined);
}

/** The learner's current resume, without its bytes. */
export async function getCurrentResume(userId: string): Promise<ResumeFileInfo | null> {
  const profile = await prisma.learnerProfile.findUnique({
    where: { userId },
    select: { resumeFile: { select: { id: true, name: true, mime: true, createdAt: true } } },
  });
  return profile?.resumeFile ?? null;
}

/**
 * A resume file the learner may open: their current one, or the one sent with one of
 * their own applications. Null for anything else, so ids can't be guessed.
 */
export async function findOwnResume(
  userId: string,
  applicationId?: string,
): Promise<{ id: string } | null> {
  if (applicationId) {
    const app = await prisma.application.findFirst({
      where: { id: applicationId, userId },
      select: { resumeFileId: true },
    });
    return app?.resumeFileId ? { id: app.resumeFileId } : null;
  }
  const profile = await prisma.learnerProfile.findUnique({
    where: { userId },
    select: { resumeFileId: true },
  });
  return profile?.resumeFileId ? { id: profile.resumeFileId } : null;
}

/** The file sent with an application, for the admin download. */
export async function applicationResumeFile(applicationId: string): Promise<{ id: string } | null> {
  const app = await prisma.application.findUnique({
    where: { id: applicationId },
    select: { resumeFileId: true },
  });
  return app?.resumeFileId ? { id: app.resumeFileId } : null;
}

/** Name, type and bytes of one file. Callers check who may read it first. */
export async function readResumeFile(
  id: string,
): Promise<{ name: string; mime: string; bytes: Uint8Array } | null> {
  const row = await prisma.resumeFile.findUnique({
    where: { id },
    select: { name: true, mime: true, key: true, data: true },
  });
  if (!row) return null;
  const bytes = row.key
    ? await getPrivateFile(row.key)
    : row.data
      ? new Uint8Array(row.data)
      : null;
  return bytes ? { name: row.name, mime: row.mime, bytes } : null;
}
