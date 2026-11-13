import "server-only";
import { randomBytes } from "node:crypto";
import { env } from "@/lib/env";

/**
 * File storage. With S3_BUCKET set (on AWS), files go to S3 and the database keeps
 * only the key. Without it (local development), callers keep the bytes in Postgres.
 * Credentials come from the server's IAM role, never from env vars or code.
 */
export const s3Enabled = Boolean(env.S3_BUCKET);

let client: import("@aws-sdk/client-s3").S3Client | null = null;

async function s3() {
  const { S3Client } = await import("@aws-sdk/client-s3");
  client ??= new S3Client({ region: env.S3_REGION });
  return client;
}

/** "resumes/<user>/2026-11-07-ab12cd.pdf" */
export function resumeKey(userId: string, ext: string, now = new Date()): string {
  const day = now.toISOString().slice(0, 10);
  return `resumes/${userId}/${day}-${randomBytes(4).toString("hex")}.${ext}`;
}

export async function putPrivateFile(key: string, bytes: Uint8Array, contentType: string) {
  if (!env.S3_BUCKET) throw new Error("S3_NOT_CONFIGURED");
  const { PutObjectCommand } = await import("@aws-sdk/client-s3");
  await (
    await s3()
  ).send(
    new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
      Body: bytes,
      ContentType: contentType,
      // Encrypted at rest. The bucket itself must block all public access.
      ServerSideEncryption: "AES256",
    }),
  );
}

export async function deletePrivateFile(key: string) {
  if (!env.S3_BUCKET) return;
  const { DeleteObjectCommand } = await import("@aws-sdk/client-s3");
  await (await s3()).send(new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
}

/** Reads a private file back, for admin downloads. Null when S3 isn't set up or the key is gone. */
export async function getPrivateFile(key: string): Promise<Uint8Array | null> {
  if (!env.S3_BUCKET) return null;
  const { GetObjectCommand } = await import("@aws-sdk/client-s3");
  try {
    const out = await (await s3()).send(new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
    return out.Body ? await out.Body.transformToByteArray() : null;
  } catch {
    return null;
  }
}
