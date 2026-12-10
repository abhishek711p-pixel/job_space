import "server-only";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";
import { deletePrivateFile, getPrivateFile, putPrivateFile, s3Enabled } from "@/lib/storage";

/** The browser shrinks photos to 320px before upload, so real files are about 20 to 60 KB. */
export const MAX_PHOTO_BYTES = 400_000;

const TYPES = {
  "image/jpeg": { ext: "jpg", magic: [0xff, 0xd8, 0xff] },
  "image/png": { ext: "png", magic: [0x89, 0x50, 0x4e, 0x47] },
  "image/webp": { ext: "webp", magic: [0x52, 0x49, 0x46, 0x46] },
} as const;

export type PhotoMime = keyof typeof TYPES;

/** Trust the bytes, not the browser's label. */
export function sniffPhoto(bytes: Uint8Array): PhotoMime | null {
  for (const [mime, { magic }] of Object.entries(TYPES) as [
    PhotoMime,
    (typeof TYPES)[PhotoMime],
  ][]) {
    if (magic.every((b, i) => bytes[i] === b)) {
      if (mime === "image/webp" && String.fromCharCode(...bytes.slice(8, 12)) !== "WEBP") continue;
      return mime;
    }
  }
  return null;
}

/**
 * The address of a learner's photo: only one they uploaded here. The Google or LinkedIn
 * sign-in picture is not shown, because it often belongs to a different name (a shared or
 * work Google account, or Google's own letter avatar), so it would not match the name on
 * the account. Without an upload, every avatar shows the initials of the learner's name.
 */
export function photoUrlFor(user: { id: string; photoVersion: number | null }): string | null {
  return user.photoVersion ? `/api/photo/${user.id}?v=${user.photoVersion}` : null;
}

export async function savePhoto(userId: string, bytes: Uint8Array, mime: PhotoMime) {
  const before = await prisma.userPhoto.findUnique({ where: { userId }, select: { key: true } });
  let key: string | null = null;
  if (s3Enabled) {
    key = `photos/${userId}/${randomBytes(6).toString("hex")}.${TYPES[mime].ext}`;
    await putPrivateFile(key, bytes, mime);
  }
  const data = key ? null : new Uint8Array(bytes);
  await prisma.$transaction([
    prisma.userPhoto.upsert({
      where: { userId },
      create: { userId, key, data, mime },
      update: { key, data, mime },
    }),
    // Seconds since 2020: always grows, fits a 32 bit column for decades.
    prisma.user.update({
      where: { id: userId },
      data: { photoVersion: Math.floor((Date.now() - 1_577_836_800_000) / 1000) },
    }),
  ]);
  if (before?.key && before.key !== key) await deletePrivateFile(before.key).catch(() => {});
}

export async function removePhoto(userId: string) {
  const before = await prisma.userPhoto.findUnique({ where: { userId }, select: { key: true } });
  await prisma.$transaction([
    prisma.userPhoto.deleteMany({ where: { userId } }),
    prisma.user.update({ where: { id: userId }, data: { photoVersion: null } }),
  ]);
  if (before?.key) await deletePrivateFile(before.key).catch(() => {});
}

export async function readPhoto(
  userId: string,
): Promise<{ bytes: Uint8Array; mime: string } | null> {
  const row = await prisma.userPhoto.findUnique({
    where: { userId },
    select: { key: true, data: true, mime: true },
  });
  if (!row) return null;
  const bytes = row.key
    ? await getPrivateFile(row.key)
    : row.data
      ? new Uint8Array(row.data)
      : null;
  return bytes ? { bytes, mime: row.mime } : null;
}

/** Keep a sign-in picture only when it is a plain https address. */
export function cleanOAuthPhoto(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 1000) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}
