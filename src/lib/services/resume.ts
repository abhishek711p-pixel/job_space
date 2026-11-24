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

type NewFile = { bytes: Uint8Array; mime: string; name: string };

// Same lock as applying, so a resume can't be replaced halfway through an application.
function lockUser(tx: Prisma.TransactionClient, userId: string) {
  return tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`apply:${userId}`}))`;
}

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
    await prisma.resumeFile.delete({ where: { id: stored.id } }).catch(() => undefined);
    if (stored.key) await deletePrivateFile(stored.key).catch(() => undefined);
    throw err;
  }

  if (orphanKey) await deletePrivateFile(orphanKey).catch(() => undefined);
}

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

export async function applicationResumeFile(applicationId: string): Promise<{ id: string } | null> {
  const app = await prisma.application.findUnique({
    where: { id: applicationId },
    select: { resumeFileId: true },
  });
  return app?.resumeFileId ? { id: app.resumeFileId } : null;
}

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
