"use server";

import { refresh, revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth/session";
import { hitRateLimit, LIMITS, retryText } from "@/lib/rate-limit";
import { extractResumeText } from "@/lib/resume/extract";
import { checkResumeFile, cleanFileName, RESUME_MIME } from "@/lib/resume/file";
import { isReadableText, parseResume } from "@/lib/resume/parse";
import { applyParsedResume, savePreferences, saveProfile } from "@/lib/services/profile";
import { fromScan, type CheckField } from "@/lib/resume/check";
import { submitApplication } from "@/lib/services/applications";

import { z } from "zod";
import { profileFormSchema, type ProfileDraft } from "@/lib/validators/profile";

export type ResumeFound = {
  contact: boolean;
  experience: number;
  education: number;
  skills: number;
  /** Fields read with low confidence, for the review form to point out. */
  check: CheckField[];
};

type ReadResumeResult =
  | { ok: true; found: ResumeFound }
  | { ok: false; reason: "invalid" | "unreadable" | "signin"; error: string };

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
          ? "We couldn't read any text in this PDF, even as a scan. Upload a clearer copy, a text PDF or a Word file."
          : "This file has no text we can read.",
    };
  }

  // A scan read by OCR is filled in, but everything doubtful is shown for checking.
  const parsed = extracted.ok && extracted.ocr ? fromScan(parseResume(text)) : parseResume(text);
  const { check: toCheck } = await applyParsedResume(
    user,
    parsed,
    { bytes, mime: RESUME_MIME[check.kind], name: cleanFileName(file.name, check.kind) },
    source,
  );
  revalidatePath("/for-you");
  revalidatePath("/jobs");
  revalidatePath("/profile/career");

  return {
    ok: true,
    found: {
      contact: Boolean(parsed.email || parsed.phone || parsed.name),
      experience: parsed.experiences.length,
      education: parsed.education.length,
      skills: parsed.skills.length,
      check: toCheck,
    },
  };
}

type SaveProfileResult =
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
  // Expected CTC and notice period are part of every profile, so applying never asks again.
  if (parsed.data.expectedCtcLpa == null || parsed.data.noticePeriod == null) {
    return {
      ok: false,
      error: "Check the highlighted fields.",
      fieldErrors: {
        ...(parsed.data.expectedCtcLpa == null ? { expectedCtcLpa: "Add your expected CTC" } : {}),
        ...(parsed.data.noticePeriod == null ? { noticePeriod: "Choose your notice period" } : {}),
      },
    };
  }

  const result = await saveProfile(user.id, parsed.data);
  if (!result.ok) {
    if (result.error === "RESUME_REQUIRED") {
      return { ok: false, error: "Upload your resume to save your profile." };
    }
    if (result.error === "EXPERIENCE_REQUIRED") {
      return {
        ok: false,
        error: "Check the highlighted fields.",
        fieldErrors: { totalExpYears: "Add a role, or choose Fresher." },
      };
    }
    return {
      ok: false,
      error: "Check the highlighted fields.",
      fieldErrors: { email: "This email is already used by another account." },
    };
  }
  revalidatePath("/for-you");
  revalidatePath("/jobs");
  revalidatePath("/profile/career");
  return { ok: true };
}

// A field left out was not asked (the profile has it); a field sent as null was left empty.
const preferencesSchema = z.object({
  expectedCtcLpa: profileFormSchema.shape.expectedCtcLpa.unwrap().optional(),
  noticePeriod: profileFormSchema.shape.noticePeriod.unwrap().optional(),
});

/** The Qualify step's short form: only the answers a finished profile is missing. */
export async function savePreferencesAction(input: {
  expectedCtcLpa?: number | null;
  noticePeriod?: string | null;
}): Promise<SaveProfileResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Your session ended. Sign in again." };

  const parsed = preferencesSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".");
      fieldErrors[key] ??=
        key === "expectedCtcLpa" && input.expectedCtcLpa == null
          ? "Add your expected CTC"
          : key === "noticePeriod"
            ? "Choose your notice period"
            : issue.message;
    }
    return { ok: false, error: "Check the highlighted fields.", fieldErrors };
  }
  if (!(await savePreferences(user.id, parsed.data))) {
    return { ok: false, error: "Finish your profile first." };
  }
  revalidatePath("/profile/career");
  return { ok: true };
}

type SubmitApplicationResult = { ok: true } | { ok: false; error: string; refresh?: boolean };

const APPLY_ERRORS = {
  job_closed: "This job isn't taking applications any more.",
  external: "This company takes applications on its own website.",
  profile: "Finish your profile first.",
  no_passport: "You need a valid passport at this job's level to apply.",
  used_up: "You've used every application on your passport.",
  already: "You've already applied to this job.",
  note_too_long: "Keep the note under 500 characters.",
} as const;

export async function submitApplicationAction(
  jobId: string,
  note: string,
): Promise<SubmitApplicationResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Your session ended. Sign in again." };

  const limited = await hitRateLimit(`apply:${user.id}`, LIMITS.applyPerUser);
  if (!limited.ok)
    return { ok: false, error: `Too many tries. ${retryText(limited.retryInSeconds)}` };

  const result = await submitApplication(user.id, String(jobId ?? ""), String(note ?? ""));
  if (!result.ok) {
    return {
      ok: false,
      error: APPLY_ERRORS[result.reason],
      refresh: result.reason !== "note_too_long",
    };
  }
  refresh();
  revalidatePath("/for-you");
  revalidatePath("/jobs");
  return { ok: true };
}
