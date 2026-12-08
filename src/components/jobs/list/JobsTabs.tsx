import Link from "@/components/ui/Link";

const TABS = [
  { href: "/jobs", label: "All jobs" },
  { href: "/for-you", label: "For you" },
  { href: "/saved", label: "Saved" },
] as const;

/** All jobs, For you and Saved: the three ways into the job list. */
export default function JobsTabs({
  current,
  className = "",
}: {
  current: (typeof TABS)[number]["href"];
  className?: string;
}) {
  return (
    <nav aria-label="Job lists" className={`flex gap-2 ${className}`}>
      {TABS.map((tab) =>
        tab.href === current ? (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current="page"
            className="bg-fg text-canvas rounded-full px-4 py-1.5 text-[14px] font-semibold"
          >
            {tab.label}
          </Link>
        ) : (
          <Link
            key={tab.href}
            href={tab.href}
            className="border-line bg-surface text-subtle hover:text-fg rounded-full border px-4 py-1.5 text-[14px] font-semibold transition-colors"
          >
            {tab.label}
          </Link>
        ),
      )}
    </nav>
  );
}
