"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth/session";
import { hitRateLimit, LIMITS, retryText } from "@/lib/rate-limit";
import { extractResumeText } from "@/lib/resume/extract";
import { checkResumeFile, cleanFileName, RESUME_MIME } from "@/lib/resume/file";
import { isReadableText, parseResume } from "@/lib/resume/parse";
import { applyParsedResume } from "@/lib/services/profile";
import { fromScan, type CheckField } from "@/lib/resume/check";
import { MAX_PHOTO_BYTES, removePhoto, savePhoto, sniffPhoto } from "@/lib/services/photo";
import type { ProfileDraft } from "@/lib/validators/profile";

type ReplaceResumeResult =
  | {
      ok: true;
      name: string;
      draft: ProfileDraft;
      check: CheckField[];
      found: { experience: number; education: number; skills: number };
    }
  | { ok: false; error: string };

export async function replaceResumeAction(formData: FormData): Promise<ReplaceResumeResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Your session ended. Sign in again." };

  const limited = await hitRateLimit(`resume:${user.id}`, LIMITS.resumeUploadPerUser);
  if (!limited.ok) {
    return {
      ok: false,
      error: `You've uploaded a lot of files in a short time. ${retryText(limited.retryInSeconds)}`,
    };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false, error: "Choose a file first." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const check = checkResumeFile(bytes, file.size, ["pdf", "docx"]);
  if (!check.ok) return { ok: false, error: check.error };

  const extracted = await extractResumeText(bytes, check.kind);
  if (!extracted.ok && extracted.reason === "busy") {
    return { ok: false, error: "Lots of people are uploading right now. Try again in a minute." };
  }
  const text = extracted.ok ? extracted.text : "";
  if (!isReadableText(text)) {
    return {
      ok: false,
      error:
        check.kind === "pdf"
          ? "We couldn't read any text in this PDF, even as a scan. Upload a clearer copy, a text PDF or a Word file."
          : "This file has no text we can read.",
    };
  }

  const name = cleanFileName(file.name, check.kind);
  // A scan read by OCR is filled in, but everything doubtful is shown for checking.
  const parsed = extracted.ok && extracted.ocr ? fromScan(parseResume(text)) : parseResume(text);
  const { draft, check: toCheck } = await applyParsedResume(
    user,
    parsed,
    { bytes, mime: RESUME_MIME[check.kind], name },
    "RESUME",
    { replaceAll: true },
  );

  revalidatePath("/for-you");
  revalidatePath("/jobs");
  revalidatePath("/profile/career");

  return {
    ok: true,
    name,
    draft,
    check: toCheck,
    found: {
      experience: parsed.experiences.length,
      education: parsed.education.length,
      skills: parsed.skills.length,
    },
  };
}

export async function setWhatsappAction(on: boolean): Promise<{ ok: boolean }> {
  const user = await getSessionUser();
  if (!user) return { ok: false };
  if (!(await hitRateLimit(`prefs:${user.id}`, LIMITS.prefsPerUser)).ok) return { ok: false };
  await prisma.user.update({ where: { id: user.id }, data: { whatsappOptIn: Boolean(on) } });
  return { ok: true };
}

export async function setThemeAction(theme: unknown): Promise<{ ok: boolean }> {
  if (theme !== "LIGHT" && theme !== "DARK") return { ok: false };
  const user = await getSessionUser();
  if (!user) return { ok: false };
  if (user.theme === theme) return { ok: true };
  if (!(await hitRateLimit(`prefs:${user.id}`, LIMITS.prefsPerUser)).ok) return { ok: false };
  await prisma.user.update({ where: { id: user.id }, data: { theme } });
  return { ok: true };
}

type PhotoResult = { ok: true } | { ok: false; error: string };

export async function uploadPhotoAction(formData: FormData): Promise<PhotoResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Your session ended. Sign in again." };

  const limited = await hitRateLimit(`photo:${user.id}`, LIMITS.resumeUploadPerUser);
  if (!limited.ok) {
    return { ok: false, error: `Too many uploads. ${retryText(limited.retryInSeconds)}` };
  }

  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose a photo." };
  if (file.size > MAX_PHOTO_BYTES) return { ok: false, error: "That photo is too large." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffPhoto(bytes);
  if (!mime) return { ok: false, error: "Use a JPG, PNG or WebP photo." };

  await savePhoto(user.id, bytes, mime);
  return { ok: true };
}

export async function removePhotoAction(): Promise<PhotoResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Your session ended. Sign in again." };
  await removePhoto(user.id);
  return { ok: true };
}
