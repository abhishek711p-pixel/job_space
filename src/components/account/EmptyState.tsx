import Link from "@/components/ui/Link";
import type { LucideIcon } from "lucide-react";

type Props = {
  icon: LucideIcon;
  title: string;
  body: string;
  action?: { href: string; label: string };
  children?: React.ReactNode;
};

export default function EmptyState({ icon: Icon, title, body, action, children }: Props) {
  return (
    <div className="border-line bg-surface mt-6 rounded-2xl border p-6 text-center">
      <span className="bg-accent-soft text-accent mx-auto grid h-12 w-12 place-items-center rounded-xl">
        <Icon size={22} aria-hidden />
      </span>
      <p className="text-fg mt-3 text-[17px] font-semibold">{title}</p>
      <p className="text-subtle mx-auto mt-1 max-w-sm text-[15px] leading-relaxed">{body}</p>
      {children}
      {action && (
        <Link
          href={action.href}
          className="bg-fg text-canvas mt-5 block rounded-xl py-3 text-[15px] font-semibold"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}
