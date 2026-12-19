"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowUpDown,
  CheckCircle2,
  Filter,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import Link from "@/components/ui/Link";
import Dropdown from "@/components/ui/Dropdown";
import DebouncedSearchInput from "@/components/admin/DebouncedSearchInput";
import CursorPagination from "@/components/admin/CursorPagination";
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from "@/app/admin/categories/actions";
import {
  ALLOWED_CATEGORY_ICONS,
  CATEGORY_ICON_LABELS,
  cleanCategoryName,
  slugifyCategory,
  type CategoryIconValue,
} from "@/lib/admin/category";
import { formatCappedCount } from "@/lib/admin/pagination";
import { CATEGORY_ICONS, FALLBACK_ICON } from "@/lib/icons";
import type {
  AdminCategoryRow,
  CategoryFilter,
  CategorySort,
} from "@/lib/services/admin-categories";

const FILTER_OPTIONS: { value: CategoryFilter; label: string }[] = [
  { value: "all", label: "All categories" },
  { value: "with_jobs", label: "With jobs" },
  { value: "empty", label: "Empty (no jobs)" },
];

const SORT_OPTIONS: { value: CategorySort; label: string }[] = [
  { value: "sortOrder_asc", label: "Display order" },
  { value: "newest", label: "Newest first" },
  { value: "name_asc", label: "Name (A to Z)" },
  { value: "name_desc", label: "Name (Z to A)" },
  { value: "jobs_desc", label: "Most jobs" },
];

const ICON_OPTIONS: { value: CategoryIconValue; label: string }[] = ALLOWED_CATEGORY_ICONS.map(
  (value) => ({
    value,
    label: CATEGORY_ICON_LABELS[value],
  }),
);

function buildHref(
  pathname: string,
  current: URLSearchParams,
  patch: Record<string, string | null>,
) {
  const sp = new URLSearchParams(current.toString());
  for (const [k, v] of Object.entries(patch)) {
    if (!v) sp.delete(k);
    else sp.set(k, v);
  }
  const qs = sp.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

export default function CategoryManager({
  rows,
  total,
  totalCapped,
  hasPrev,
  hasNext,
  prevCursor,
  nextCursor,
  filter,
  sort,
  q,
}: {
  rows: AdminCategoryRow[];
  total: number;
  totalCapped: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  prevCursor: string | null;
  nextCursor: string | null;
  filter: CategoryFilter;
  sort: CategorySort;
  q: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCategoryRow | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [icon, setIcon] = useState<CategoryIconValue>("briefcase");
  const [sortOrder, setSortOrder] = useState("0");
  const [formError, setFormError] = useState<string | null>(null);

  const [deleting, setDeleting] = useState<AdminCategoryRow | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [banner, setBanner] = useState<{ kind: "success" | "error"; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!formOpen && !deleting) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFormOpen(false);
        setDeleting(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [formOpen, deleting]);

  function updateQuery(patch: Record<string, string | null>) {
    router.replace(buildHref(pathname, searchParams, { ...patch, cursor: null, dir: null }), {
      scroll: false,
    });
  }

  function openCreate() {
    setEditing(null);
    setName("");
    setSlug("");
    setSlugTouched(false);
    setIcon("briefcase");
    setSortOrder(String(rows.length > 0 ? Math.max(...rows.map((r) => r.sortOrder)) + 1 : 0));
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(cat: AdminCategoryRow) {
    const validIcon = (ALLOWED_CATEGORY_ICONS as readonly string[]).includes(cat.icon)
      ? (cat.icon as CategoryIconValue)
      : "briefcase";
    setEditing(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setSlugTouched(false);
    setIcon(validIcon);
    setSortOrder(String(cat.sortOrder));
    setFormError(null);
    setFormOpen(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const cleaned = cleanCategoryName(name);
    if (cleaned.length < 2) {
      setFormError("Category name must be at least 2 characters.");
      return;
    }

    startTransition(async () => {
      const payload = {
        name: cleaned,
        slug: slugTouched ? slug : undefined,
        icon,
        sortOrder: Number(sortOrder) || 0,
      };
      const res = editing
        ? await updateCategoryAction(editing.id, payload)
        : await createCategoryAction(payload);
      if (!res.ok) {
        setFormError(res.message);
        return;
      }
      setFormOpen(false);
      setBanner({ kind: "success", message: res.message });
      router.refresh();
    });
  }

  function handleConfirmDelete() {
    if (!deleting) return;
    setDeleteError(null);
    startTransition(async () => {
      const res = await deleteCategoryAction(deleting.id);
      if (!res.ok) {
        setDeleteError(res.message);
        return;
      }
      setDeleting(null);
      setBanner({ kind: "success", message: res.message });
      router.refresh();
    });
  }

  const prevHref = prevCursor
    ? buildHref(pathname, searchParams, { cursor: prevCursor, dir: "prev" })
    : pathname;
  const nextHref = nextCursor
    ? buildHref(pathname, searchParams, { cursor: nextCursor, dir: "next" })
    : pathname;
  const summaryText = formatCappedCount(total, totalCapped, "category", "categories");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-fg text-2xl font-semibold tracking-tight md:text-[28px]">Categories</h1>
          <p className="text-subtle mt-1 text-[15px]">
            Organize job categories, display order, and navigation icons cleanly at scale.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="bg-fg text-canvas flex items-center gap-2 rounded-xl px-4 py-2.5 text-[15px] font-semibold transition-opacity hover:opacity-90"
        >
          <Plus size={18} aria-hidden />
          Add Category
        </button>
      </div>

      {banner && (
        <div
          role={banner.kind === "error" ? "alert" : "status"}
          className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium ${
            banner.kind === "error" ? "bg-danger-soft text-danger" : "bg-success-soft text-success"
          }`}
        >
          <span className="flex items-center gap-2">
            {banner.kind === "error" ? (
              <AlertCircle size={18} aria-hidden />
            ) : (
              <CheckCircle2 size={18} aria-hidden />
            )}
            {banner.message}
          </span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setBanner(null)}
            className="opacity-70 hover:opacity-100"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <DebouncedSearchInput
          param="q"
          initialValue={q}
          placeholder="Search category name or slug..."
          label="Search categories"
          className="w-full lg:max-w-sm"
        />

        <div className="flex flex-wrap items-center gap-2">
          <Dropdown
            label="Filter categories"
            value={filter}
            options={FILTER_OPTIONS}
            icon={Filter}
            onChange={(val) => updateQuery({ filter: val === "all" ? null : val })}
            triggerClassName="border-line bg-surface text-fg hover:bg-canvas h-10 rounded-xl border px-3 text-sm font-medium"
          />
          <Dropdown
            label="Sort categories"
            value={sort}
            options={SORT_OPTIONS}
            icon={ArrowUpDown}
            align="right"
            onChange={(val) => updateQuery({ sort: val === "sortOrder_asc" ? null : val })}
            triggerClassName="border-line bg-surface text-fg hover:bg-canvas h-10 rounded-xl border px-3 text-sm font-medium"
          />
        </div>
      </div>

      <p className="text-subtle text-sm">{summaryText}</p>

      {rows.length === 0 ? (
        <div className="border-line bg-surface rounded-lg border p-8 text-center">
          <p className="text-fg text-[17px] font-semibold">No categories match</p>
          <p className="text-subtle mt-1 text-[15px]">
            {q || filter !== "all"
              ? "Try clearing your search or filter criteria."
              : "Create your first job category to organize listings."}
          </p>
        </div>
      ) : (
        <>
          <ul className="space-y-3 md:hidden">
            {rows.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.icon] ?? FALLBACK_ICON;
              return (
                <li key={cat.id} className="border-line bg-surface rounded-lg border p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="bg-canvas border-line text-fg grid h-10 w-10 shrink-0 place-items-center rounded-xl border">
                        <Icon size={18} aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <p className="text-fg truncate font-semibold">{cat.name}</p>
                        <p className="text-subtle truncate font-mono text-xs">{cat.slug}</p>
                      </div>
                    </div>
                    <span className="bg-canvas text-subtle rounded-lg px-2 py-1 text-xs font-medium">
                      Order {cat.sortOrder}
                    </span>
                  </div>
                  <p className="text-subtle mt-3 text-sm">
                    {cat.publishedJobs.toLocaleString("en-IN")} live {" "}
                    {cat.totalJobs.toLocaleString("en-IN")} total jobs
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(cat)}
                      className="border-line text-fg hover:bg-canvas inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium"
                    >
                      <Pencil size={14} aria-hidden />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError(null);
                        setDeleting(cat);
                      }}
                      className="border-line text-subtle hover:border-danger/40 hover:text-danger inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium"
                    >
                      <Trash2 size={14} aria-hidden />
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="border-line bg-surface hidden overflow-x-auto rounded-lg border md:block">
            <table className="w-full text-left text-[15px]">
              <thead className="border-line text-subtle border-b text-sm">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Category
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Slug
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Order
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Live jobs
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Total jobs
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {rows.map((cat) => {
                  const Icon = CATEGORY_ICONS[cat.icon] ?? FALLBACK_ICON;
                  return (
                    <tr key={cat.id}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="bg-canvas border-line text-fg grid h-9 w-9 shrink-0 place-items-center rounded-xl border">
                            <Icon size={17} aria-hidden />
                          </span>
                          <span className="text-fg font-semibold">{cat.name}</span>
                        </div>
                      </td>
                      <td className="text-subtle px-4 py-3 font-mono text-xs">{cat.slug}</td>
                      <td className="text-fg px-4 py-3 tabular-nums">{cat.sortOrder}</td>
                      <td className="text-fg px-4 py-3 tabular-nums">
                        {cat.publishedJobs.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        <Link
                          href={`/admin/jobs?category=${encodeURIComponent(cat.slug)}`}
                          className="text-fg underline underline-offset-4"
                        >
                          {cat.totalJobs.toLocaleString("en-IN")}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(cat)}
                            className="border-line text-fg hover:bg-canvas rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${cat.name}`}
                            onClick={() => {
                              setDeleteError(null);
                              setDeleting(cat);
                            }}
                            className="border-line text-subtle hover:border-danger/40 hover:text-danger rounded-lg border px-2.5 py-1.5 text-sm font-medium transition-colors"
                          >
                            <Trash2 size={15} aria-hidden />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <CursorPagination
        hasPrev={hasPrev}
        hasNext={hasNext}
        prevHref={prevHref}
        nextHref={nextHref}
        summary={summaryText}
      />

      {formOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cat-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <form
            onSubmit={handleSave}
            className="border-line bg-surface w-full max-w-md rounded-lg border p-5 shadow-2xl md:p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id="cat-modal-title" className="text-fg text-lg font-bold">
                {editing ? `Edit "${editing.name}"` : "Add Category"}
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setFormOpen(false)}
                className="text-subtle hover:text-fg"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="cat-name" className="text-fg text-sm font-semibold">
                  Category name
                </label>
                <input
                  id="cat-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setName(nextName);
                    if (!slugTouched) setSlug(slugifyCategory(nextName));
                  }}
                  placeholder="e.g. Data Science & AI"
                  className="ui-input mt-1.5 h-10 text-sm"
                />
              </div>

              <div>
                <label htmlFor="cat-slug" className="text-fg text-sm font-semibold">
                  URL slug
                </label>
                <input
                  id="cat-slug"
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value);
                  }}
                  placeholder="auto-generated"
                  className="ui-input mt-1.5 h-10 font-mono text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-fg block text-sm font-semibold">Icon</span>
                  <div className="mt-1.5">
                    <Dropdown
                      label="Category icon"
                      value={icon}
                      options={ICON_OPTIONS}
                      onChange={(v) => setIcon(v as CategoryIconValue)}
                      triggerClassName="border-line bg-canvas text-fg h-10 w-full rounded-xl border px-3 text-sm font-medium"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="cat-order" className="text-fg text-sm font-semibold">
                    Display order
                  </label>
                  <input
                    id="cat-order"
                    type="number"
                    min={0}
                    max={10000}
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="ui-input mt-1.5 h-10 text-sm"
                  />
                </div>
              </div>

              {formError && (
                <p role="alert" className="text-danger text-xs font-medium">
                  {formError}
                </p>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => setFormOpen(false)}
                className="border-line text-fg hover:bg-canvas rounded-xl border px-4 py-2 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={pending}
                className="bg-fg text-canvas rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-50"
              >
                {pending ? "Saving..." : editing ? "Save changes" : "Create category"}
              </button>
            </div>
          </form>
        </div>
      )}

      {deleting && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cat-del-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="border-line bg-surface w-full max-w-md rounded-lg border p-5 shadow-2xl">
            <h2 id="cat-del-title" className="text-fg text-lg font-bold">
              Delete category &ldquo;{deleting.name}&rdquo;?
            </h2>
            <p className="text-subtle mt-1.5 text-sm leading-relaxed">
              {deleting.totalJobs > 0
                ? `This category currently has ${deleting.totalJobs.toLocaleString("en-IN")} assigned ${deleting.totalJobs === 1 ? "job" : "jobs"}. Move or delete those jobs before deleting this category.`
                : "This permanently removes this unused category."}
            </p>
            {deleteError && (
              <p role="alert" className="text-danger mt-2 text-xs font-medium">
                {deleteError}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => setDeleting(null)}
                className="border-line text-fg hover:bg-canvas rounded-xl border px-4 py-2 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={handleConfirmDelete}
                className="bg-danger rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {pending ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
