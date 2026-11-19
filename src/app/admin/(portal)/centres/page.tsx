import { Suspense } from "react";
import { connection } from "next/server";
import { z } from "zod";
import { CheckCircle2, MapPin, Plus, Search } from "lucide-react";
import Link from "@/components/ui/Link";
import Select from "@/components/ui/Select";
import CentreImport from "@/components/admin/CentreImport";
import { requireAdmin } from "@/lib/admin/auth";
import { listCentresForAdmin } from "@/lib/services/centres";
import { CENTRE_BRAND_LABELS, mapsUrl } from "@/lib/qualify/centres";
import { setCentreActiveAction } from "@/app/admin/centres/actions";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const filtersSchema = z.object({
  q: z.string().trim().max(80).optional().catch(undefined),
  state: z.string().trim().max(60).optional().catch(undefined),
  show: z.enum(["active", "off", "all"]).default("active").catch("active"),
  page: z.coerce.number().int().min(1).max(10000).default(1).catch(1),
  saved: z.enum(["added", "updated"]).optional().catch(undefined),
});
type Filters = z.infer<typeof filtersSchema>;

const tabs = [
  { label: "In use", show: "active" },
  { label: "Turned off", show: "off" },
  { label: "All", show: "all" },
] as const;

export default function AdminCentresPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-fg text-2xl font-bold tracking-tight md:text-3xl">Test centres</h1>
          <p className="text-subtle mt-1 text-[15px]">
            PW centres where offline rounds happen. Pick them on each job.
          </p>
        </div>
        <Link
          href="/admin/centres/new"
          className="bg-fg text-canvas flex items-center gap-2 rounded-xl px-4 py-2.5 text-[15px] font-semibold"
        >
          <Plus size={18} aria-hidden />
          Add centre
        </Link>
      </div>

      <div className="mt-6">
        <CentreImport />
      </div>

      <Suspense fallback={<ListSkeleton />}>
        <CentreList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function hrefWith(f: Partial<Filters>) {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  if (f.state) sp.set("state", f.state);
  if (f.show && f.show !== "active") sp.set("show", f.show);
  if (f.page && f.page > 1) sp.set("page", String(f.page));
  const qs = sp.toString();
  return qs ? `/admin/centres?${qs}` : "/admin/centres";
}

async function CentreList({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  await requireAdmin("/admin/centres");
  const f = filtersSchema.parse(await searchParams);
  const { rows, total, pages, states } = await listCentresForAdmin(f);

  return (
    <div className="mt-6 space-y-4">
      {f.saved && (
        <p
          role="status"
          className="bg-success-soft text-success flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium"
        >
          <CheckCircle2 size={18} aria-hidden />
          {f.saved === "added" ? "Centre added. You can pick it on jobs now." : "Changes saved."}
        </p>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Filter centres" className="flex gap-1">
          {tabs.map((t) => (
            <Link
              key={t.show}
              href={hrefWith({ ...f, show: t.show, page: 1, saved: undefined })}
              aria-current={f.show === t.show ? "page" : undefined}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                f.show === t.show
                  ? "bg-fg text-canvas"
                  : "border-line text-fg hover:bg-surface border"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </nav>

        <form action="/admin/centres" role="search" className="flex flex-wrap items-center gap-2">
          {f.show !== "active" && <input type="hidden" name="show" value={f.show} />}
          <label htmlFor="centre-state" className="sr-only">
            State
          </label>
          <Select id="centre-state" name="state" defaultValue={f.state ?? ""} className="md:w-48">
            <option value="">All states</option>
            {states.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          <div className="relative min-w-0 flex-1 md:flex-none">
            <Search
              size={16}
              className="text-subtle pointer-events-none absolute top-1/2 left-3 z-10 -translate-y-1/2"
              aria-hidden
            />
            <label htmlFor="centre-search" className="sr-only">
              Search centres
            </label>
            <input
              id="centre-search"
              name="q"
              type="search"
              defaultValue={f.q}
              placeholder="Name, city, area, pincode"
              className="ui-input pl-9 md:w-64"
            />
          </div>
          <button
            type="submit"
            className="border-line text-fg hover:bg-surface min-h-11 rounded-xl border px-4 text-sm font-medium transition-colors"
          >
            Search
          </button>
        </form>
      </div>

      <p className="text-subtle text-sm">
        {total} {total === 1 ? "centre" : "centres"}
      </p>

      {rows.length === 0 ? (
        <div className="border-line bg-surface rounded-2xl border p-8 text-center">
          <p className="text-fg text-[17px] font-semibold">No centres here</p>
          <p className="text-subtle mt-1 text-[15px]">
            Add one, import a CSV, or try another filter.
          </p>
        </div>
      ) : (
        <ul className="border-line bg-surface divide-line divide-y overflow-hidden rounded-2xl border">
          {rows.map((c) => (
            <li key={c.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
              <div className="min-w-0 flex-1">
                <p className="text-fg text-[16px] font-semibold">
                  {c.name}
                  {!c.active && (
                    <span className="bg-canvas text-subtle ml-2 rounded-full px-2 py-0.5 align-middle text-xs font-medium">
                      Off
                    </span>
                  )}
                </p>
                <p className="text-subtle text-sm">
                  {CENTRE_BRAND_LABELS[c.brand]} · {c.city}, {c.state}
                  {c.pincode ? ` ${c.pincode}` : ""}
                </p>
                <p className="text-subtle truncate text-sm">{c.address}</p>
                <p className="text-subtle mt-1 text-xs">
                  {c._count.jobs} {c._count.jobs === 1 ? "job" : "jobs"} · {c._count.bookings}{" "}
                  {c._count.bookings === 1 ? "booking" : "bookings"}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <a
                  href={mapsUrl(c)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="border-line text-fg flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium"
                >
                  <MapPin size={14} aria-hidden />
                  Map
                </a>
                <Link
                  href={`/admin/centres/${c.id}/edit`}
                  className="border-line text-fg rounded-lg border px-3 py-1.5 text-sm font-medium"
                >
                  Edit
                </Link>
                <form action={setCentreActiveAction.bind(null, c.id, !c.active)}>
                  <button
                    type="submit"
                    className="border-line text-fg rounded-lg border px-3 py-1.5 text-sm font-medium"
                  >
                    {c.active ? "Turn off" : "Turn on"}
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between gap-3">
          {f.page > 1 ? (
            <Link
              href={hrefWith({ ...f, page: f.page - 1, saved: undefined })}
              className="border-line text-fg rounded-xl border px-4 py-2 text-sm font-medium"
            >
              Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-subtle text-sm">
            Page {f.page} of {pages}
          </span>
          {f.page < pages ? (
            <Link
              href={hrefWith({ ...f, page: f.page + 1, saved: undefined })}
              className="border-line text-fg rounded-xl border px-4 py-2 text-sm font-medium"
            >
              Next
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="mt-6 animate-pulse space-y-3" aria-busy="true" aria-label="Loading centres">
      <div className="bg-line h-10 w-72 rounded-full" />
      <div className="border-line bg-surface h-72 rounded-2xl border" />
    </div>
  );
}
