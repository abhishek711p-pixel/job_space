import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { connection } from "next/server";
import { Users } from "lucide-react";
import { requireAdmin } from "@/lib/admin/auth";
import { formatPhone } from "@/lib/auth/phone";
import { formatIstDate, formatIstDay, roundFormatFor } from "@/lib/qualify/rules";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import { formatCappedCount } from "@/lib/admin/pagination";
import { AttemptResult, PassportBadge } from "@/components/admin/LearnerBadges";
import CursorPagination from "@/components/admin/CursorPagination";
import DeleteLearnerButton from "@/components/admin/DeleteLearnerButton";
import AdminLearnerFilters from "@/components/admin/AdminLearnerFilters";
import DebouncedSearchInput from "@/components/admin/DebouncedSearchInput";
import { sortedLevels } from "@/lib/cms/helpers";
import {
  countLearnersForAdmin,
  isLearnerFilter,
  listLearnersForAdmin,
  type LearnerFilter,
} from "@/lib/services/admin-learners";

export const metadata: Metadata = { title: "Learners Admin Job Space" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function one(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

function hrefWith(p: {
  filter?: LearnerFilter;
  q?: string;
  sort?: "newest" | "name_asc";
  cursor?: string | null;
  dir?: "next" | "prev";
}) {
  const s = new URLSearchParams();
  if (p.filter && p.filter !== "registered") s.set("filter", p.filter);
  if (p.q) s.set("q", p.q);
  if (p.sort && p.sort !== "newest") s.set("sort", p.sort);
  if (p.cursor) s.set("cursor", p.cursor);
  if (p.dir && p.cursor) s.set("dir", p.dir);
  const qs = s.toString();
  return `/admin/learners${qs ? `?${qs}` : ""}`;
}

export default function AdminLearnersPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <h1 className="text-fg text-2xl font-semibold tracking-tight md:text-[28px]">Users & Learners</h1>
      <p className="text-subtle mt-1 text-[15px]">
        Registered users, Qualification round participants, passport levels, applications, and test
        results.
      </p>
      <Suspense fallback={<div className="bg-line mt-6 h-96 animate-pulse rounded-lg" />}>
        <LearnersTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function LearnersTable({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  await requireAdmin("/admin/learners");
  const sp = await searchParams;
  const raw = one(sp.filter);
  const filter: LearnerFilter = isLearnerFilter(raw) ? raw : "registered";
  const q = one(sp.q).trim();
  const sort = one(sp.sort) === "name_asc" ? "name_asc" : "newest";
  const cursor = one(sp.cursor) || undefined;
  const dir = one(sp.dir) === "prev" ? "prev" : "next";
  const now = new Date();

  const [cms, result, counts] = await Promise.all([
    getPublishedCmsConfig(),
    listLearnersForAdmin({ filter, q, cursor, dir, sort, now }),
    countLearnersForAdmin(now),
  ]);
  const formatMap = roundFormatFor(cms.rules, cms.levels);
  const filters: { key: LearnerFilter; label: string }[] = [
    { key: "registered", label: "All users" },
    { key: "all", label: "With rounds" },
    ...sortedLevels(cms.levels).map((lvl) => ({
      key: `level${lvl.level}` as LearnerFilter,
      label: `Level ${lvl.level}`,
    })),
    { key: "none", label: "No passport" },
    { key: "booked", label: "Round booked" },
  ];

  const summary = formatCappedCount(result.total, result.totalCapped, "learner", "learners");
  const prevHref = result.prevCursor
    ? hrefWith({ filter, q, sort, cursor: result.prevCursor, dir: "prev" })
    : hrefWith({ filter, q, sort });
  const nextHref = result.nextCursor
    ? hrefWith({ filter, q, sort, cursor: result.nextCursor, dir: "next" })
    : hrefWith({ filter, q, sort });

  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <DebouncedSearchInput
          param="q"
          initialValue={q}
          placeholder="Search name, phone, email, or Passport ID..."
          label="Search learners"
          className="w-full max-w-md"
        />

        <AdminLearnerFilters
          filter={filter}
          sort={sort}
          options={filters.map((item) => ({ value: item.key, label: `${item.label} (${counts[item.key].toLocaleString("en-IN")})` }))}
        />
      </div>

      <p className="text-subtle text-sm">
        {summary}
        {q ? ` matching "${q}"` : ""}
      </p>

      {result.rows.length === 0 ? (
        <div className="border-line bg-surface rounded-lg border p-10 text-center">
          <Users size={24} className="text-subtle mx-auto" aria-hidden />
          <p className="text-fg mt-3 font-semibold">No matching users or learners</p>
          <p className="text-subtle mt-1 text-sm">
            Try switching filters or adjusting your search query.
          </p>
        </div>
      ) : (
        <div className="border-line bg-surface overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-line bg-canvas text-subtle border-b text-xs">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Learner</th>
                <th scope="col" className="px-4 py-3 font-semibold">Passport</th>
                <th scope="col" className="px-4 py-3 font-semibold">Applications</th>
                <th scope="col" className="px-4 py-3 font-semibold">Latest test</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-line divide-y">
              {result.rows.map((u) => {
                const passport = u.passports[0] ?? null;
                const valid = passport ? passport.validTo > now && passport.booking.level !== null : false;
                const last = u.bookings[0] ?? null;
                return (
                  <tr key={u.id} className="hover:bg-canvas/50">
                    <td className="px-4 py-3">
                      <Link href={`/admin/learners/${u.id}`} className="text-fg font-semibold hover:underline">{u.name ?? "No name"}</Link>
                      <p className="text-subtle mt-0.5 break-all text-xs">{u.phone ? formatPhone(u.phone) : (u.email ?? "No contact")}{u.city ? ` ${u.city}` : ""}</p>
                    </td>
                    <td className="px-4 py-3">
                      <PassportBadge level={passport?.level ?? null} valid={valid} levels={cms.levels} />
                      {passport && <p className="text-subtle mt-1 text-xs">{passport.hunterId} {valid ? "to" : "ended"} {formatIstDate(passport.validTo)}</p>}
                    </td>
                    <td className="text-fg px-4 py-3 tabular-nums">{passport && valid ? `${passport._count.applications} of ${passport.applicationsTotal}` : "None"}</td>
                    <td className="px-4 py-3">
                      {last ? <>
                        <AttemptResult attempt={last} levels={cms.levels} />
                        <p className="text-subtle mt-1 text-xs">Level {last.targetLevel} {formatMap[last.mode].title}{last.scorePercent !== null ? ` ${last.scorePercent}%` : ""} {formatIstDay(last.slotAt)}</p>
                        <p className="text-subtle mt-0.5 text-xs">{u._count.bookings} {u._count.bookings === 1 ? "test" : "tests"} taken</p>
                      </> : <span className="text-subtle">No tests</span>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex flex-wrap items-start justify-end gap-2">
                        <Link href={`/admin/learners/${u.id}`} aria-label={`View profile for ${u.name ?? "unnamed learner"}`} className="border-line text-fg hover:bg-canvas inline-flex whitespace-nowrap rounded-md border px-3 py-2 text-xs font-semibold">View profile</Link>
                        <DeleteLearnerButton id={u.id} label={[u.name, u.email ?? u.phone].filter(Boolean).join(" · ") || "this learner"} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <CursorPagination
        hasPrev={result.hasPrev}
        hasNext={result.hasNext}
        prevHref={prevHref}
        nextHref={nextHref}
        summary={summary}
      />
    </div>
  );
}
