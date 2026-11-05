import Link from "next/link";
import { Book, Code, House, TrendingUp, User } from "lucide-react";

const chips = [
  { label: "Internships", href: "/jobs?type=Internship", icon: Book },
  { label: "Freshers", href: "/jobs?experience=fresher", icon: User },
  { label: "Remote", href: "/jobs?location=Remote", icon: House },
  { label: "Tech", href: "/jobs?category=tech", icon: Code },
  { label: "Sales and ops", href: "/jobs?category=sales-ops", icon: TrendingUp },
];

export default function CategoryChips() {
  return (
    <nav aria-label="Quick filters" className="-mx-4 mt-5 md:hidden">
      <ul className="flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {chips.map(({ label, href, icon: Icon }) => (
          <li key={label} className="shrink-0">
            <Link
              href={href}
              className="flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2.5 text-[15px] font-medium text-fg transition-colors active:bg-accent-soft"
            >
              <Icon size={16} className="text-subtle" aria-hidden />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}