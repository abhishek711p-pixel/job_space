import Link from "@/components/ui/Link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function CursorPagination({
  hasPrev,
  hasNext,
  prevHref,
  nextHref,
  summary,
}: {
  hasPrev: boolean;
  hasNext: boolean;
  prevHref: string;
  nextHref: string;
  summary: string;
}) {
  if (!hasPrev && !hasNext) return null;

  return (
    <nav
      aria-label="Pagination"
      className="border-line bg-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm"
    >
      <p className="text-subtle text-xs sm:text-sm">{summary}</p>
      <div className="flex items-center gap-2">
        {hasPrev ? (
          <Link
            href={prevHref}
            className="border-line text-fg hover:bg-canvas inline-flex items-center gap-1 rounded-xl border px-3.5 py-2 font-medium transition-colors"
          >
            <ChevronLeft size={16} aria-hidden />
            Previous
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="border-line text-subtle inline-flex items-center gap-1 rounded-xl border px-3.5 py-2 font-medium opacity-40"
          >
            <ChevronLeft size={16} aria-hidden />
            Previous
          </span>
        )}

        {hasNext ? (
          <Link
            href={nextHref}
            className="border-line text-fg hover:bg-canvas inline-flex items-center gap-1 rounded-xl border px-3.5 py-2 font-medium transition-colors"
          >
            Next
            <ChevronRight size={16} aria-hidden />
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="border-line text-subtle inline-flex items-center gap-1 rounded-xl border px-3.5 py-2 font-medium opacity-40"
          >
            Next
            <ChevronRight size={16} aria-hidden />
          </span>
        )}
      </div>
    </nav>
  );
}
