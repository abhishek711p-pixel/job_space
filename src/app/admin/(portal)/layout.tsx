import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { Suspense } from "react";
import {
  Briefcase,
  ClipboardCheck,
  Inbox,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  MapPin,
  Plus,
} from "lucide-react";
import ThemeToggle from "@/components/layout/ThemeToggle";
import { requireAdmin } from "@/lib/admin/auth";
import { adminLogoutAction } from "@/app/admin/login/actions";
import BrandLogo from "@/components/layout/BrandLogo";
import SectionBoundary from "@/components/feedback/SectionBoundary";

export const metadata: Metadata = {
  title: "Admin · Job Space",
  robots: { index: false, follow: false },
};

const links = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/jobs", label: "Jobs", icon: Briefcase },
  { href: "/admin/jobs/new", label: "Post a job", icon: Plus },
  { href: "/admin/applications", label: "Applications", icon: Inbox },
  { href: "/admin/rounds", label: "Rounds", icon: ClipboardCheck },
  { href: "/admin/centres", label: "Centres", icon: MapPin },
];

/**
 * Every admin page renders inside this gate, so nothing is sent to a visitor
 * who isn't signed in as admin. Pages and actions check again on their own.
 */
async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}

function GateSkeleton() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="bg-line h-8 w-48 rounded-lg" />
      <div className="border-line bg-surface mt-6 h-64 rounded-2xl border" />
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-canvas min-h-dvh">
      <header className="border-line bg-surface/90 sticky top-0 z-30 border-b backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link href="/admin" className="flex items-center gap-2">
            <BrandLogo size={30} />
            <span className="text-fg font-semibold whitespace-nowrap">
              Job Space <span className="text-subtle font-normal">Admin</span>
            </span>
          </Link>
          <nav aria-label="Admin" className="ml-auto hidden items-center gap-0.5 lg:flex">
            {links.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="text-fg hover:bg-canvas flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium whitespace-nowrap transition-colors xl:px-3"
              >
                <Icon size={16} aria-hidden />
                {label}
              </Link>
            ))}
            <Link
              href="/"
              className="text-subtle hover:bg-canvas flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium whitespace-nowrap transition-colors xl:px-3"
            >
              <ExternalLink size={16} aria-hidden />
              <span className="sr-only xl:not-sr-only">View site</span>
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-1 lg:ml-0">
            <ThemeToggle />
            <form action={adminLogoutAction}>
              <button
                type="submit"
                aria-label="Sign out"
                className="text-subtle hover:bg-canvas hover:text-fg flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors"
              >
                <LogOut size={16} aria-hidden />
                <span className="hidden sm:inline lg:hidden xl:inline">Sign out</span>
              </button>
            </form>
          </div>
        </div>
        <nav
          aria-label="Admin mobile"
          className="flex [scrollbar-width:none] gap-1 overflow-x-auto px-4 pb-2 lg:hidden [&::-webkit-scrollbar]:hidden"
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

      <main className="mx-auto max-w-6xl px-4 py-6 md:py-10">
        <Suspense fallback={<GateSkeleton />}>
          <SectionBoundary what="this page">
            <AdminGate>{children}</AdminGate>
          </SectionBoundary>
        </Suspense>
      </main>
    </div>
  );
}
