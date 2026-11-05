import Link from "next/link";
import { Book, Briefcase, Code, House, TrendingUp, User } from "lucide-react";
import type { LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  book: Book,
  user: User,
  house: House,
  code: Code,
  chart: TrendingUp,
  briefcase: Briefcase,
};

export type Chip = { label: string; href: string; icon: string };

export default function CategoryChips({ chips }: { chips: Chip[] }) {
  if (chips.length === 0) return null;

  return (
    <nav aria-label="Quick filters" className="-mx-4 mt-5 md:hidden">
      <ul className="flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {chips.map(({ label, href, icon }) => {
          const Icon = ICONS[icon] ?? Briefcase;
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                className="flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2.5 text-[15px] font-medium text-fg transition-colors active:bg-accent-soft"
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