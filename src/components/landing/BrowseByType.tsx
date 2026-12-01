import Link from "@/components/ui/Link";
import { CATEGORY_ICONS, FALLBACK_ICON } from "@/lib/icons";

type BrowseItem = { label: string; href: string; icon: string; count: number };

export default function BrowseByType({
  items,
  heading = "Browse by type",
}: {
  items: BrowseItem[];
  heading?: string;
}) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="browse-heading" className="mt-10 px-4 md:hidden">
      <h2 id="browse-heading" className="text-fg text-[22px] font-bold tracking-tight">
        {heading}
      </h2>
      <ul className="mt-4 grid grid-cols-2 gap-3">
        {items.map(({ label, href, icon, count }) => {
          const Icon = CATEGORY_ICONS[icon] ?? FALLBACK_ICON;
          return (
            <li key={href}>
              <Link
                href={href}
                className="border-line bg-surface active:bg-canvas block h-full rounded-2xl border p-4 transition-colors"
              >
                <Icon size={22} className="text-accent" aria-hidden />
                <p className="text-fg mt-6 text-[17px] font-semibold">{label}</p>
                <p className="text-subtle mt-1 text-[15px]">
                  {count} {count === 1 ? "job" : "jobs"}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
