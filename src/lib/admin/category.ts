/** Category names typed by an admin, turned into stable URL slugs ("Sales & ops" -> "sales-and-ops"). */

export const CATEGORY_NAME_MIN = 2;
export const CATEGORY_NAME_MAX = 40;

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

/** Tidies spacing; keeps the admin's capitalisation. */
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

/** Case and spacing insensitive match against existing categories. */
export function findCategoryByName<T extends { name: string; slug: string }>(
  categories: T[],
  typed: string,
): T | undefined {
  const wanted = cleanCategoryName(typed).toLowerCase();
  if (!wanted) return undefined;
  const slug = slugifyCategory(wanted);
  return categories.find((c) => c.name.toLowerCase() === wanted || c.slug === slug);
}
