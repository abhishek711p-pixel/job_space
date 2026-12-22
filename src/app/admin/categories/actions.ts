"use server";

import { revalidatePath, updateTag } from "next/cache";
import { assertAdmin } from "@/lib/admin/auth";
import { categoryMutationSchema } from "@/lib/admin/category";
import {
  CATEGORIES_CACHE_TAG,
  createCategoryAdmin,
  deleteCategoryAdmin,
  updateCategoryAdmin,
} from "@/lib/services/admin-categories";
import { ADMIN_DASHBOARD_CACHE_TAG } from "@/lib/services/admin-jobs";
import { JOBS_CACHE_TAG } from "@/lib/services/job-scope";

export type CategoryActionResult = {
  ok: boolean;
  message: string;
};

function refreshCategoryCaches() {
  updateTag(CATEGORIES_CACHE_TAG);
  updateTag(JOBS_CACHE_TAG);
  updateTag(ADMIN_DASHBOARD_CACHE_TAG);
  revalidatePath("/", "layout");
  revalidatePath("/admin", "layout");
  revalidatePath("/admin/categories");
}

export async function createCategoryAction(raw: {
  name: string;
  slug?: string;
  icon?: string;
  sortOrder: number | string;
}): Promise<CategoryActionResult> {
  await assertAdmin();
  const parsed = categoryMutationSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Enter a valid category.",
    };
  }
  const res = await createCategoryAdmin(parsed.data);
  if (!res.ok) return { ok: false, message: res.message };
  refreshCategoryCaches();
  return { ok: true, message: `Category "${res.category.name}" created.` };
}

export async function updateCategoryAction(
  id: string,
  raw: {
    name: string;
    slug?: string;
    icon?: string;
    sortOrder: number | string;
  },
): Promise<CategoryActionResult> {
  await assertAdmin();
  if (!id || typeof id !== "string") {
    return { ok: false, message: "Invalid category ID." };
  }
  const parsed = categoryMutationSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Enter valid category details.",
    };
  }
  const res = await updateCategoryAdmin(id, parsed.data);
  if (!res.ok) return { ok: false, message: res.message };
  refreshCategoryCaches();
  return { ok: true, message: `Updated category "${res.category.name}".` };
}

export async function deleteCategoryAction(id: string): Promise<CategoryActionResult> {
  await assertAdmin();
  if (!id || typeof id !== "string") {
    return { ok: false, message: "Invalid category ID." };
  }
  const res = await deleteCategoryAdmin(id);
  if (!res.ok) return res;
  refreshCategoryCaches();
  return res;
}
