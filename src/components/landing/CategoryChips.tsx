import Link from "@/components/ui/Link";
import { CATEGORY_ICONS, FALLBACK_ICON } from "@/lib/icons";

export type Chip = { label: string; href: string; icon: string };

export default function CategoryChips({ chips }: { chips: Chip[] }) {
  if (chips.length === 0) return null;

  return (
    <nav aria-label="Quick filters" className="-mx-4 mt-5 md:hidden">
      <ul className="flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 [&::-webkit-scrollbar]:hidden">
        {chips.map(({ label, href, icon }) => {
          const Icon = CATEGORY_ICONS[icon] ?? FALLBACK_ICON;
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                className="border-line bg-surface text-fg active:bg-accent-soft flex items-center gap-2 rounded-full border px-4 py-2.5 text-[15px] font-medium transition-colors"
              >
                <Icon size={16} className="text-subtle" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
