"use server";

import { getSessionUser } from "@/lib/auth/session";
import { hitRateLimit, LIMITS, retryText } from "@/lib/rate-limit";
import { extractResumeText } from "@/lib/resume/extract";
import { checkResumeFile, cleanFileName, RESUME_MIME } from "@/lib/resume/file";
import { isReadableText, parseResume } from "@/lib/resume/parse";
import { applyParsedResume, saveProfile } from "@/lib/services/profile";
import { profileFormSchema, type ProfileDraft } from "@/lib/validators/profile";

export type ResumeFound = {
  contact: boolean;
  experience: number;
  education: number;
  skills: number;
};

export type ReadResumeResult =
  | { ok: true; found: ResumeFound }
  | { ok: false; reason: "invalid" | "unreadable" | "signin"; error: string };

/** Reads an uploaded resume or LinkedIn PDF and fills the profile draft with what it finds. */
export async function readResumeAction(formData: FormData): Promise<ReadResumeResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, reason: "signin", error: "Your session ended. Sign in again." };

  const limited = await hitRateLimit(`resume:${user.id}`, LIMITS.resumeUploadPerUser);
  if (!limited.ok) {
    return {
      ok: false,
      reason: "invalid",
      error: `You've uploaded a lot of files in a short time. ${retryText(limited.retryInSeconds)}`,
    };
  }

  const source = formData.get("source") === "linkedin" ? "LINKEDIN" : "RESUME";
  const file = formData.get("file");
  if (!(file instanceof File))
    return { ok: false, reason: "invalid", error: "Choose a file first." };

  const bytes = new Uint8Array(await file.arrayBuffer());
  const check = checkResumeFile(
    bytes,
    file.size,
    source === "LINKEDIN" ? ["pdf"] : ["pdf", "docx"],
  );
  if (!check.ok) return { ok: false, reason: "invalid", error: check.error };

  const extracted = await extractResumeText(bytes, check.kind);
  if (!extracted.ok && extracted.reason === "busy") {
    return {
      ok: false,
      reason: "invalid",
      error: "Lots of people are uploading right now. Try again in a minute.",
    };
  }
  const text = extracted.ok ? extracted.text : "";
  if (!isReadableText(text)) {
    return {
      ok: false,
      reason: "unreadable",
      error:
        check.kind === "pdf"
          ? "This PDF has no text we can read. It's usually a scan or a photo of a page."
          : "This file has no text we can read.",
    };
  }

  const parsed = parseResume(text);
  await applyParsedResume(
    user,
    parsed,
    { bytes, mime: RESUME_MIME[check.kind], name: cleanFileName(file.name, check.kind) },
    source,
  );

  return {
    ok: true,
    found: {
      contact: Boolean(parsed.email || parsed.phone || parsed.name),
      experience: parsed.experiences.length,
      education: parsed.education.length,
      skills: parsed.skills.length,
    },
  };
}

export type SaveProfileResult =
  { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };

export async function saveProfileAction(input: ProfileDraft): Promise<SaveProfileResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Your session ended. Sign in again." };

  const parsed = profileFormSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".");
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false, error: "Check the highlighted fields.", fieldErrors };
  }

  const result = await saveProfile(user.id, parsed.data);
  if (!result.ok) {
    return {
      ok: false,
      error: "Check the highlighted fields.",
      fieldErrors: { email: "This email is already used by another account." },
    };
  }
  return { ok: true };
}
