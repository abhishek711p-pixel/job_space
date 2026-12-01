import Link from "@/components/ui/Link";
import { ArrowRight } from "lucide-react";

export default function DashboardPreviewCard({
  title,
  subtitle,
  headerAction,
  hasMore,
  viewMoreHref,
  viewMoreLabel = "View More",
  className = "",
  children,
}: {
  title: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  hasMore: boolean;
  viewMoreHref: string;
  viewMoreLabel?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`border-line bg-surface flex flex-col rounded-2xl border ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-4 pb-2 md:px-5 md:pt-5">
        <div className="min-w-0">
          <h2 className="text-fg text-[17px] font-semibold">{title}</h2>
          {subtitle && <p className="text-subtle mt-0.5 text-xs">{subtitle}</p>}
        </div>
        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </div>

      <div className="flex-1 px-4 pb-4 md:px-5 md:pb-5">{children}</div>

      {hasMore && (
        <div className="border-line bg-canvas/50 rounded-b-2xl border-t">
          <Link
            href={viewMoreHref}
            className="text-accent hover:bg-canvas flex items-center justify-between px-4 py-3 text-sm font-semibold transition-colors md:px-5"
          >
            <span>{viewMoreLabel}</span>
            <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
      )}
    </section>
  );
}
