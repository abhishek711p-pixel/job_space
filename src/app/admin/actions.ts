"use server";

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
import { checkCategoryName } from "@/lib/admin/category";
import { ensureCategory } from "@/lib/services/admin-jobs";
import { createJobSchema, updateJobSchema } from "@/lib/validators/job";
import { formDataToJobInput, formDataToValues } from "@/lib/admin/job-form";
import { assertAdmin } from "@/lib/admin/auth";

const CENTRES_REQUIRED =
  "This job is Level 3 because of its pay, and Level 3 rounds happen only at a PW centre. Pick at least one centre.";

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

function resolveIndustry(
  formData: FormData,
): { ok: true; category?: { name: string; slug: string } } | { ok: false; error: string } {
  const explicitSlug = formData.get("categorySlug");
  const rawIndustry = formData.get("industry");
  if (typeof explicitSlug === "string" && explicitSlug.trim() && typeof rawIndustry !== "string") {
    return { ok: true };
  }
  const raw =
    typeof rawIndustry === "string"
      ? rawIndustry
      : typeof formData.get("newCategoryName") === "string"
        ? String(formData.get("newCategoryName"))
        : "";
  const check = checkCategoryName(raw);
  if (!check.ok) return check;
  formData.set("categorySlug", check.slug);
  return { ok: true, category: { name: check.name, slug: check.slug } };
}

function refreshCaches() {
  updateTag(JOBS_CACHE_TAG);
  revalidatePath("/admin", "layout");
}

export async function createJobAction(
  _prev: JobFormState,
  formData: FormData,
): Promise<JobFormState> {
  await assertAdmin();

  const industry = resolveIndustry(formData);
  if (!industry.ok) {
    return failed(formData, "Fix the highlighted fields.", { industry: [industry.error] });
  }
  const archive = formData.get("intent") === "archive";
  const parsed = createJobSchema.safeParse({
    ...formDataToJobInput(formData),
    audience: "PUBLIC",
    status: archive ? "CLOSED" : "PUBLISHED",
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
  const categorySlug = industry.category
    ? await ensureCategory(industry.category.name, industry.category.slug)
    : parsed.data.categorySlug;

  try {
    const job = await createJob({
      ...parsed.data,
      categorySlug,
      audience: "PUBLIC",
      status: archive ? "CLOSED" : "PUBLISHED",
    });
    await applyLogo(job.company.id, logo);
  } catch (err) {
    if (err instanceof Error && err.message === "CATEGORY_NOT_FOUND") {
      return failed(formData, "That industry doesn't exist.", {
        industry: ["Choose or enter a valid industry."],
      });
    }
    if (err instanceof Error && err.message === "CENTRES_REQUIRED") {
      return failed(formData, "Fix the highlighted fields.", { centreIds: [CENTRES_REQUIRED] });
    }
    throw err;
  }

  refreshCaches();
  redirect(archive ? "/admin/jobs?saved=updated" : "/admin/jobs?saved=created");
}

export async function updateJobAction(
  id: string,
  _prev: JobFormState,
  formData: FormData,
): Promise<JobFormState> {
  await assertAdmin();

  const industry = resolveIndustry(formData);
  if (!industry.ok) {
    return failed(formData, "Fix the highlighted fields.", { industry: [industry.error] });
  }
  const archive = formData.get("intent") === "archive";
  const input = formDataToJobInput(formData);
  const parsed = updateJobSchema.safeParse({
    ...input,
    audience: "PUBLIC",
    ...(archive ? { status: "CLOSED" as const } : {}),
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
  const categorySlug = industry.category
    ? await ensureCategory(industry.category.name, industry.category.slug)
    : parsed.data.categorySlug;

  let job;
  try {
    job = await updateJob(id, {
      ...parsed.data,
      categorySlug,
      audience: "PUBLIC",
      ...(archive ? { status: "CLOSED" as const } : {}),
    });
  } catch (err) {
    if (err instanceof Error && err.message === "CATEGORY_NOT_FOUND") {
      return failed(formData, "That industry doesn't exist.", {
        industry: ["Choose or enter a valid industry."],
      });
    }
    if (err instanceof Error && err.message === "CENTRES_REQUIRED") {
      return failed(formData, "Fix the highlighted fields.", { centreIds: [CENTRES_REQUIRED] });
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

export async function setJobStatusAction(id: string, status: string): Promise<void> {
  await assertAdmin();

  const args = statusArgs.parse({ id, status });
  await updateJob(args.id, { status: args.status });
  refreshCaches();
}
