"use server";

import { JOB_DESCRIPTION_REQUIRED } from "@/lib/services/jobs";
import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import {
  clearCompanyLogo,
  createJob,
  JOBS_CACHE_TAG,
  setCompanyLogo,
  updateJob,
} from "@/lib/services/jobs";
import { checkLogo } from "@/lib/admin/logo";
import { cleanCategoryName } from "@/lib/admin/category";
import {
  ADMIN_DASHBOARD_CACHE_TAG,
  deleteJobAdmin,
} from "@/lib/services/admin-jobs";
import { CATEGORIES_CACHE_TAG } from "@/lib/services/admin-categories";
import { createJobSchema, updateJobSchema } from "@/lib/validators/job";
import { formDataToJobInput, formDataToValues } from "@/lib/admin/job-form";
import { prisma } from "@/lib/db";
import { assertAdmin } from "@/lib/admin/auth";

const CENTRES_REQUIRED = "Pick at least one PW centre for an offline qualification round.";

export type JobFormState = {
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
  submittedAt?: number;
};

function failed(formData: FormData, message: string, fieldErrors?: JobFormState["fieldErrors"]) {
  return { message, fieldErrors, values: formDataToValues(formData), submittedAt: Date.now() };
}

type LogoChange =
  | { kind: "none" }
  | { kind: "remove" }
  | { kind: "upload"; bytes: Uint8Array; mime: string }
  | { kind: "error"; message: string };

async function readLogo(formData: FormData): Promise<LogoChange> {
  const file = formData.get("logo");
  if (file instanceof File && file.size > 0) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const check = checkLogo(bytes);
    return check.ok
      ? { kind: "upload", bytes, mime: check.mime }
      : { kind: "error", message: check.error };
  }
  return formData.get("removeLogo") === "on" ? { kind: "remove" } : { kind: "none" };
}

async function applyLogo(companyId: string, change: LogoChange) {
  if (change.kind === "upload") await setCompanyLogo(companyId, change.bytes, change.mime);
  else if (change.kind === "remove") await clearCompanyLogo(companyId);
}

async function resolveIndustry(formData: FormData): Promise<{ ok: true; slug: string } | { ok: false; error: string }> {
  const explicitSlug = formData.get("categorySlug");
  const rawIndustry = formData.get("industry");
  const legacyName = typeof rawIndustry === "string" ? cleanCategoryName(rawIndustry) : "";
  const slug = typeof explicitSlug === "string" ? explicitSlug.trim() : "";
  const category = slug
    ? await prisma.category.findUnique({ where: { slug }, select: { slug: true } })
    : !formData.has("categorySlug") && legacyName
      ? await prisma.category.findFirst({ where: { name: { equals: legacyName, mode: "insensitive" } }, select: { slug: true } })
      : null;
  if (!category) return { ok: false, error: "Select an existing category from the Categories panel." };
  formData.set("categorySlug", category.slug);
  return { ok: true, slug: category.slug };
}

function refreshCaches() {
  updateTag(JOBS_CACHE_TAG);
  updateTag(CATEGORIES_CACHE_TAG);
  updateTag(ADMIN_DASHBOARD_CACHE_TAG);
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
}

async function saveJobDraft(formData: FormData, draftId?: string, jobId?: string): Promise<JobFormState> {
  const title = String(formData.get("title") ?? "").trim();
  if (!title || title.length > 120) {
    return failed(formData, "Enter a job title to save a draft.", { title: ["Enter a title of 1–120 characters."] });
  }
  const values = formDataToValues(formData);
  values.title = title;
  const logo = await readLogo(formData);
  if (logo.kind === "error") return failed(formData, "Fix the highlighted fields.", { logo: [logo.message] });
  const previous = draftId ? await prisma.adminJobDraft.findUnique({ where: { id: draftId }, select: { values: true } }) : null;
  if (logo.kind === "none" && previous?.values && typeof previous.values === "object" && !Array.isArray(previous.values) && previous.values.removeLogo === "on") values.removeLogo = "on";
  const data = {
    title,
    values,
    ...(logo.kind === "upload" ? { logoData: Buffer.from(logo.bytes), logoMime: logo.mime } : {}),
    ...(logo.kind === "remove" ? { logoData: null, logoMime: null } : {}),
  };
  if (draftId) {
    const saved = await prisma.adminJobDraft.updateMany({ where: { id: draftId }, data });
    if (!saved.count) return failed(formData, "This saved draft no longer exists.");
  } else if (jobId) {
    await prisma.adminJobDraft.upsert({ where: { jobId }, create: { ...data, jobId }, update: data });
  } else {
    await prisma.adminJobDraft.create({ data });
  }
  revalidatePath("/admin", "layout");
  redirect("/admin/jobs/drafts?saved=1");
}

export async function submitSavedJobDraftAction(draftId: string, prev: JobFormState, formData: FormData): Promise<JobFormState> {
  await assertAdmin();
  const draft = await prisma.adminJobDraft.findUnique({ where: { id: draftId } });
  if (!draft) return failed(formData, "This saved draft no longer exists.");
  if (formData.get("intent") === "draft") return saveJobDraft(formData, draftId);
  const file = formData.get("logo");
  if (!(file instanceof File && file.size > 0) && formData.get("removeLogo") !== "on") {
    if (draft.logoData && draft.logoMime) {
      formData.set("logo", new File([Buffer.from(draft.logoData)], "saved-logo", { type: draft.logoMime }));
    } else if (draft.values && typeof draft.values === "object" && !Array.isArray(draft.values) && draft.values.removeLogo === "on") {
      formData.set("removeLogo", "on");
    }
  }
  if (draft.jobId) {
    formData.set("status", "PUBLISHED");
    return updateJobAction(draft.jobId, prev, formData, draftId);
  }
  return createJobAction(prev, formData, draftId);
}

export async function deleteSavedJobDraftAction(id: string): Promise<void> {
  await assertAdmin();
  await prisma.adminJobDraft.deleteMany({ where: { id } });
  revalidatePath("/admin", "layout");
}

export async function createJobAction(
  _prev: JobFormState,
  formData: FormData,
  draftId?: string,
): Promise<JobFormState> {
  await assertAdmin();
  if (formData.get("intent") === "draft") return saveJobDraft(formData, draftId);

  const industry = await resolveIndustry(formData);
  if (!industry.ok) {
    return failed(formData, "Fix the highlighted fields.", { industry: [industry.error] });
  }
  const intent = formData.get("intent");
  const isArchive = intent === "archive";
  const status = isArchive ? "CLOSED" : "PUBLISHED";

  const parsed = createJobSchema.safeParse({
    ...formDataToJobInput(formData),
    audience: "PUBLIC",
    status,
  });
  if (!parsed.success) {
    return failed(
      formData,
      "Fix the highlighted fields.",
      z.flattenError(parsed.error).fieldErrors,
    );
  }
  const logo = await readLogo(formData);
  if (logo.kind === "error") {
    return failed(formData, "Fix the highlighted fields.", { logo: [logo.message] });
  }
  const categorySlug = industry.slug;

  try {
    const job = await createJob({
      ...parsed.data,
      categorySlug,
      audience: "PUBLIC",
      status,
    }, draftId);
    await applyLogo(job.company.id, logo);
  } catch (err) {
    if (err instanceof Error && err.message === JOB_DESCRIPTION_REQUIRED) {
      return failed(formData, "Fix the highlighted fields.", { description: [err.message] });
    }
    if (err instanceof Error && err.message === "CATEGORY_NOT_FOUND") {
      return failed(formData, "That industry doesn't exist.", {
        industry: ["Choose an existing category."],
      });
    }
    if (err instanceof Error && err.message === "CENTRES_REQUIRED") {
      return failed(formData, "Fix the highlighted fields.", {
        centreIds: [CENTRES_REQUIRED],
      });
    }
    throw err;
  }

  refreshCaches();
  redirect(isArchive ? "/admin/jobs?saved=updated" : "/admin/jobs?saved=created");
}

export async function updateJobAction(
  id: string,
  _prev: JobFormState,
  formData: FormData,
  draftId?: string,
): Promise<JobFormState> {
  await assertAdmin();
  if (formData.get("intent") === "draft") return saveJobDraft(formData, draftId, id);

  const industry = await resolveIndustry(formData);
  if (!industry.ok) {
    return failed(formData, "Fix the highlighted fields.", { industry: [industry.error] });
  }
  const intent = formData.get("intent");
  const isArchive = intent === "archive";
  const statusUpdate = isArchive ? "CLOSED" : undefined;

  const input = formDataToJobInput(formData);
  const parsed = updateJobSchema.safeParse({
    ...input,
    audience: "PUBLIC",
    ...(statusUpdate ? { status: statusUpdate } : {}),
  });
  if (!parsed.success) {
    return failed(
      formData,
      "Fix the highlighted fields.",
      z.flattenError(parsed.error).fieldErrors,
    );
  }
  const logo = await readLogo(formData);
  if (logo.kind === "error") {
    return failed(formData, "Fix the highlighted fields.", { logo: [logo.message] });
  }
  const categorySlug = industry.slug;

  let job;
  try {
    job = await updateJob(id, {
      ...parsed.data,
      categorySlug,
      audience: "PUBLIC",
      ...(statusUpdate ? { status: statusUpdate } : {}),
    }, draftId);
  } catch (err) {
    if (err instanceof Error && err.message === JOB_DESCRIPTION_REQUIRED) {
      return failed(formData, "Fix the highlighted fields.", { description: [err.message] });
    }
    if (err instanceof Error && err.message === "CATEGORY_NOT_FOUND") {
      return failed(formData, "That industry doesn't exist.", {
        industry: ["Choose an existing category."],
      });
    }
    if (err instanceof Error && err.message === "CENTRES_REQUIRED") {
      return failed(formData, "Fix the highlighted fields.", {
        centreIds: [CENTRES_REQUIRED],
      });
    }
    throw err;
  }
  if (!job) return failed(formData, "This job no longer exists.");
  await applyLogo(job.company.id, logo);

  refreshCaches();
  redirect("/admin/jobs?saved=updated");
}

const statusArgs = z.object({
  id: z.string().min(1),
  status: z.enum(["PUBLISHED", "CLOSED"]),
});

export async function setJobStatusAction(id: string, status: string): Promise<string | null> {
  await assertAdmin();

  const args = statusArgs.parse({ id, status });
  try {
    await updateJob(args.id, { status: args.status });
  } catch (err) {
    if (err instanceof Error && err.message === JOB_DESCRIPTION_REQUIRED) return err.message;
    throw err;
  }
  refreshCaches();
  return null;
}

export async function deleteJobAction(id: string): Promise<{ ok: boolean; message: string }> {
  await assertAdmin();
  if (!id || typeof id !== "string") {
    return { ok: false, message: "Invalid job ID." };
  }
  const res = await deleteJobAdmin(id);
  if (!res.ok) return res;
  refreshCaches();
  return res;
}

export type ParseJdResult =
  | {
      ok: true;
      text: string;
      fields: import("@/lib/admin/jd-parser").ParsedJdFields;
      extractedCount: number;
      fileName?: string;
    }
  | { ok: false; error: string };

export async function parseJdAction(formData: FormData): Promise<ParseJdResult> {
  await assertAdmin();

  const file = formData.get("file");
  const directText = formData.get("text");
  const rawCategories = formData.get("categories");

  let categories: { slug: string; name: string }[] = [];
  if (typeof rawCategories === "string") {
    try {
      categories = JSON.parse(rawCategories);
    } catch {
      // ignore
    }
  }

  let text = typeof directText === "string" ? directText.trim() : "";
  let uploadedName: string | undefined;

  if (file instanceof File && file.size > 0) {
    uploadedName = file.name;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const { extractJdFileText } = await import("@/lib/admin/jd-file-extract");
    const extractRes = await extractJdFileText(bytes, file.name);
    if (!extractRes.ok) {
      return { ok: false, error: extractRes.error };
    }
    text = extractRes.text;
  }

  if (!text) {
    return {
      ok: false,
      error: "Please enter or paste job description text, or upload a PDF/DOCX file.",
    };
  }

  const { parseJobDescription } = await import("@/lib/admin/jd-parser");
  const { fields, extractedCount } = parseJobDescription(text, categories);

  return {
    ok: true,
    text,
    fields,
    extractedCount,
    fileName: uploadedName,
  };
}
