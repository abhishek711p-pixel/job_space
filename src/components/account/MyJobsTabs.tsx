import Link from "@/components/ui/Link";

export default function MyJobsTabs({ current }: { current: "for-you" | "applied" | "saved" }) {
  const tabs = [
    { key: "for-you", label: "For you", href: "/for-you" },
    { key: "applied", label: "Applied", href: "/applications" },
    { key: "saved", label: "Saved", href: "/saved" },
  ] as const;
  return (
    <nav
      aria-label="Your jobs"
      className="bg-canvas border-line mt-4 inline-flex rounded-full border p-1 lg:hidden"
    >
      {tabs.map((tab) => {
        const on = tab.key === current;
        return (
          <Link
            key={tab.key}
            href={tab.href}
            aria-current={on ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-[15px] font-semibold transition-colors sm:px-5 ${
              on
                ? "bg-surface text-fg shadow-[0_1px_2px_rgb(0_0_0/0.08)]"
                : "text-subtle hover:text-fg"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
