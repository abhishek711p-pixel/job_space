import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { connection } from "next/server";
import { ChevronRight, Users } from "lucide-react";
import { requireAdmin } from "@/lib/admin/auth";
import { formatPhone } from "@/lib/auth/phone";
import { formatIstDate, formatIstDay, roundFormatFor } from "@/lib/qualify/rules";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import { formatCappedCount } from "@/lib/admin/pagination";
import { AttemptResult, PassportBadge } from "@/components/admin/LearnerBadges";
import CursorPagination from "@/components/admin/CursorPagination";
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

        <div className="flex items-center gap-2 text-sm">
          <span className="text-subtle text-xs font-medium">Sort:</span>
          <Link
            href={hrefWith({ filter, q, sort: "newest" })}
            className={`rounded-lg px-3 py-1.5 font-medium ${
              sort === "newest" ? "bg-fg text-canvas" : "border-line text-fg border"
            }`}
          >
            Newest
          </Link>
          <Link
            href={hrefWith({ filter, q, sort: "name_asc" })}
            className={`rounded-lg px-3 py-1.5 font-medium ${
              sort === "name_asc" ? "bg-fg text-canvas" : "border-line text-fg border"
            }`}
          >
            Name A-Z
          </Link>
        </div>
      </div>

      <nav aria-label="Filter learners" className="flex flex-wrap gap-2">
        {filters.map((f) => {
          const on = f.key === filter;
          return (
            <Link
              key={f.key}
              href={hrefWith({ filter: f.key, q, sort })}
              aria-current={on ? "page" : undefined}
              className={`rounded-md border px-3.5 py-1.5 text-sm font-medium ${
                on ? "border-fg bg-fg text-canvas" : "border-line text-fg hover:bg-canvas"
              }`}
            >
              {f.label}
              <span className="ml-1.5 tabular-nums opacity-70">
                {counts[f.key].toLocaleString("en-IN")}
              </span>
            </Link>
          );
        })}
      </nav>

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
        <ul className="border-line bg-surface divide-line divide-y rounded-lg border">
          <li
            aria-hidden
            className="text-subtle hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_110px_minmax(0,1.5fr)_20px] gap-4 px-4 py-2.5 text-xs font-semibold tracking-wide uppercase lg:grid"
          >
            <span>Learner</span>
            <span>Passport</span>
            <span>Applications</span>
            <span>Latest test</span>
            <span />
          </li>
          {result.rows.map((u) => {
            const passport = u.passports[0] ?? null;
            const valid = passport ? passport.validTo > now : false;
            const last = u.bookings[0] ?? null;
            return (
              <li key={u.id}>
                <Link
                  href={`/admin/learners/${u.id}`}
                  className="hover:bg-canvas grid grid-cols-1 gap-3 px-4 py-4 transition-colors lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_110px_minmax(0,1.5fr)_20px] lg:items-center lg:gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-fg truncate text-[16px] font-semibold">
                      {u.name ?? "No name"}
                    </p>
                    <p className="text-subtle truncate text-sm">
                      {u.phone ? formatPhone(u.phone) : (u.email ?? "No contact")}
                      {u.city ? ` ${u.city}` : ""}
                    </p>
                  </div>

                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <PassportBadge
                      level={passport?.level ?? null}
                      valid={valid}
                      levels={cms.levels}
                    />
                    {passport && (
                      <span className="text-subtle truncate text-sm">
                        {passport.hunterId} {valid ? "to" : "ended"}{" "}
                        {formatIstDate(passport.validTo)}
                      </span>
                    )}
                  </div>

                  <p className="text-fg text-sm">
                    <span className="text-subtle lg:hidden">Applications: </span>
                    {passport && valid
                      ? `${passport._count.applications} of ${passport.applicationsTotal}`
                      : "None"}
                  </p>

                  <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
                    {last ? (
                      <>
                        <AttemptResult attempt={last} levels={cms.levels} />
                        <span className="text-subtle truncate">
                          Level {last.targetLevel} {formatMap[last.mode].title}
                          {last.scorePercent !== null ? ` ${last.scorePercent}%` : ""} {" "}
                          {formatIstDay(last.slotAt)}
                        </span>
                        <span className="text-subtle">
                           {u._count.bookings} {u._count.bookings === 1 ? "test" : "tests"} taken
                        </span>
                      </>
                    ) : (
                      <span className="text-subtle">No tests</span>
                    )}
                  </div>

                  <ChevronRight
                    size={18}
                    className="text-subtle hidden justify-self-end lg:block"
                    aria-hidden
                  />
                </Link>
              </li>
            );
          })}
        </ul>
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
