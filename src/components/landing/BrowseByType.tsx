import Link from "next/link";
import { CATEGORY_ICONS, FALLBACK_ICON } from "@/lib/icons";

export type BrowseItem = { label: string; href: string; icon: string; count: number };

export default function BrowseByType({ items }: { items: BrowseItem[] }) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="browse-heading" className="mt-10 px-4 md:hidden">
      <h2 id="browse-heading" className="text-[22px] font-bold tracking-tight text-fg">
        Browse by type
      </h2>
      <ul className="mt-4 grid grid-cols-2 gap-3">
        {items.map(({ label, href, icon, count }) => {
          const Icon = CATEGORY_ICONS[icon] ?? FALLBACK_ICON;
          return (
            <li key={href}>
              <Link
                href={href}
                className="block h-full rounded-2xl border border-line bg-surface p-4 transition-colors active:bg-canvas"
              >
                <Icon size={22} className="text-accent" aria-hidden />
                <p className="mt-6 text-[17px] font-semibold text-fg">{label}</p>
                <p className="mt-1 text-[15px] text-subtle">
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
