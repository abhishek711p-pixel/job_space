import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Briefcase, ClipboardCheck, ExternalLink, LayoutDashboard, Plus } from "lucide-react";
import ThemeToggle from "@/components/layout/ThemeToggle";
import { isAdminPortalEnabled } from "@/lib/admin/guard";
import BrandLogo from "@/components/layout/BrandLogo";

export const metadata: Metadata = {
  title: "Admin · Job Space",
  robots: { index: false, follow: false },
};

const links = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/jobs", label: "Jobs", icon: Briefcase },
  { href: "/admin/jobs/new", label: "Post a job", icon: Plus },
  { href: "/admin/rounds", label: "Rounds", icon: ClipboardCheck },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!isAdminPortalEnabled()) notFound();

  return (
    <div className="bg-canvas min-h-dvh">
      <header className="border-line bg-surface/90 sticky top-0 z-30 border-b backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link href="/admin" className="flex items-center gap-2">
            <BrandLogo size={30} />
            <span className="text-fg font-semibold">
              Job Space <span className="text-subtle font-normal">Admin</span>
            </span>
          </Link>
          <nav aria-label="Admin" className="ml-auto hidden items-center gap-1 md:flex">
            {links.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="text-fg hover:bg-canvas flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors"
              >
                <Icon size={16} aria-hidden />
                {label}
              </Link>
            ))}
            <Link
              href="/"
              className="text-subtle hover:bg-canvas flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors"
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
          className="flex [scrollbar-width:none] gap-1 overflow-x-auto px-4 pb-2 md:hidden [&::-webkit-scrollbar]:hidden"
        >
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="border-line text-fg flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium"
            >
              <Icon size={14} aria-hidden />
              {label}
            </Link>
          ))}
        </nav>
      </header>

      <p className="border-line bg-accent-soft text-fg border-b px-4 py-2 text-center text-xs font-medium">
        Admin login isn&apos;t enabled yet. This portal only opens in local development.
      </p>

      <main className="mx-auto max-w-6xl px-4 py-6 md:py-10">{children}</main>
    </div>
  );
}
