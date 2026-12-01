import { z } from "zod";

const CATEGORY_NAME_MIN = 2;
const CATEGORY_NAME_MAX = 40;

export const ALLOWED_CATEGORY_ICONS = [
  "briefcase",
  "code",
  "chart",
  "book",
  "user",
  "house",
] as const;

export type CategoryIconValue = (typeof ALLOWED_CATEGORY_ICONS)[number];

export const CATEGORY_ICON_LABELS: Record<CategoryIconValue, string> = {
  briefcase: "Briefcase (General)",
  code: "Code (Tech & Engineering)",
  chart: "Growth (Sales & Ops)",
  book: "Book (Education & Training)",
  user: "User (People & Support)",
  house: "Home (Remote & Admin)",
};

export function slugifyCategory(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function cleanCategoryName(name: string): string {
  return name.replace(/\s+/g, " ").trim();
}

export function checkCategoryName(
  raw: string,
): { ok: true; name: string; slug: string } | { ok: false; error: string } {
  const name = cleanCategoryName(raw);
  if (name.length < CATEGORY_NAME_MIN) return { ok: false, error: "Category name is too short." };
  if (name.length > CATEGORY_NAME_MAX) {
    return { ok: false, error: `Keep the category under ${CATEGORY_NAME_MAX} characters.` };
  }
  const slug = slugifyCategory(name);
  if (!slug) return { ok: false, error: "Use letters or numbers in the category name." };
  return { ok: true, name, slug };
}

export const categoryMutationSchema = z.object({
  name: z
    .string()
    .transform(cleanCategoryName)
    .refine((v) => v.length >= CATEGORY_NAME_MIN, "Category name must be at least 2 characters.")
    .refine(
      (v) => v.length <= CATEGORY_NAME_MAX,
      `Keep the category under ${CATEGORY_NAME_MAX} characters.`,
    ),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(60)
    .optional()
    .transform((v) => (v ? slugifyCategory(v) : undefined)),
  icon: z.enum(ALLOWED_CATEGORY_ICONS).default("briefcase"),
  sortOrder: z.coerce
    .number()
    .int()
    .min(0, "Sort order cannot be negative.")
    .max(10_000)
    .default(0),
});

export function findCategoryByName<T extends { name: string; slug: string }>(
  categories: T[],
  typed: string,
): T | undefined {
  const wanted = cleanCategoryName(typed).toLowerCase();
  if (!wanted) return undefined;
  const slug = slugifyCategory(wanted);
  return categories.find((c) => c.name.toLowerCase() === wanted || c.slug === slug);
}
