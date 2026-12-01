import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import CategoryManager from "@/components/admin/CategoryManager";
import {
  CATEGORY_FILTERS,
  CATEGORY_SORTS,
  listCategoriesForAdmin,
} from "@/lib/services/admin-categories";

export const metadata: Metadata = {
  title: "Categories · Admin · Job Space",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const querySchema = z.object({
  q: z.string().trim().max(80).default("").catch(""),
  filter: z.enum(CATEGORY_FILTERS).default("all").catch("all"),
  sort: z.enum(CATEGORY_SORTS).default("sortOrder_asc").catch("sortOrder_asc"),
  cursor: z.string().max(300).optional().catch(undefined),
  dir: z.enum(["next", "prev"]).default("next").catch("next"),
});

async function CategoriesLoader({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  await requireAdmin("/admin/categories");
  const parsed = querySchema.parse(await searchParams);
  const res = await listCategoriesForAdmin({
    search: parsed.q || undefined,
    filter: parsed.filter,
    sort: parsed.sort,
    cursor: parsed.cursor,
    dir: parsed.dir,
  });

  return (
    <CategoryManager
      rows={res.rows}
      total={res.total}
      totalCapped={res.totalCapped}
      hasPrev={res.hasPrev}
      hasNext={res.hasNext}
      prevCursor={res.prevCursor}
      nextCursor={res.nextCursor}
      filter={parsed.filter}
      sort={parsed.sort}
      q={parsed.q}
    />
  );
}

function CategoriesSkeleton() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Loading categories">
      <div className="bg-line h-10 w-64 rounded-xl" />
      <div className="bg-line h-11 rounded-xl" />
      <div className="bg-line h-72 rounded-2xl" />
    </div>
  );
}

export default function AdminCategoriesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<CategoriesSkeleton />}>
      <CategoriesLoader searchParams={searchParams} />
    </Suspense>
  );
}
