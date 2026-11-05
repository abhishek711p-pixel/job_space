import { Book, Briefcase, Code, House, TrendingUp, User } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  book: Book,
  user: User,
  house: House,
  code: Code,
  chart: TrendingUp,
  briefcase: Briefcase,
};

export const FALLBACK_ICON: LucideIcon = Briefcase;
