import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Briefcase, ExternalLink, LayoutDashboard, Plus } from "lucide-react";
import ThemeToggle from "@/components/layout/ThemeToggle";
import { isAdminPortalEnabled } from "@/lib/admin/guard";

export const metadata: Metadata = {
  title: "Admin · Job Space",
  robots: { index: false, follow: false },
};

const links = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/jobs", label: "Jobs", icon: Briefcase },
  { href: "/admin/jobs/new", label: "Post a job", icon: Plus },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!isAdminPortalEnabled()) notFound();

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link href="/admin" className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-fg text-[10px] font-bold text-canvas">
              PW
            </span>
            <span className="font-semibold text-fg">
              Job Space <span className="font-normal text-subtle">Admin</span>
            </span>
          </Link>
          <nav aria-label="Admin" className="ml-auto hidden items-center gap-1 md:flex">
            {links.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-fg transition-colors hover:bg-canvas"
              >
                <Icon size={16} aria-hidden />
                {label}
              </Link>
            ))}
            <Link
              href="/"
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-subtle transition-colors hover:bg-canvas"
            >
              <ExternalLink size={16} aria-hidden />
              View site
            </Link>
          </nav>
          <div className="ml-auto md:ml-0">
            <ThemeToggle />
          </div>
        </div>
        <nav
          aria-label="Admin mobile"
          className="flex gap-1 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden"
        >
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex shrink-0 items-center gap-2 rounded-full border border-line px-3 py-1.5 text-sm font-medium text-fg"
            >
              <Icon size={14} aria-hidden />
              {label}
            </Link>
          ))}
        </nav>
      </header>

      <p className="border-b border-line bg-accent-soft px-4 py-2 text-center text-xs font-medium text-fg">
        Admin login isn&apos;t enabled yet. This portal only opens in local development.
      </p>

      <main className="mx-auto max-w-6xl px-4 py-6 md:py-10">{children}</main>
    </div>
  );
}
