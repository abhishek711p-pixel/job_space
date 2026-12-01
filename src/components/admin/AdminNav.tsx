"use client";

import Link from "@/components/ui/Link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  Briefcase,
  ClipboardCheck,
  ExternalLink,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  MapPin,
  Menu,
  Plus,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import BrandLogo from "@/components/layout/BrandLogo";

const links = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/jobs", label: "Jobs", icon: Briefcase },
  { href: "/admin/jobs/new", label: "Add job", icon: Plus },
  { href: "/admin/categories", label: "Categories", icon: FolderKanban },
  { href: "/admin/applications", label: "Applications", icon: Inbox },
  { href: "/admin/rounds", label: "Rounds", icon: ClipboardCheck },
  { href: "/admin/learners", label: "Learners", icon: Users },
  { href: "/admin/centres", label: "Centres", icon: MapPin },
  { href: "/admin/cms", label: "Content", icon: SlidersHorizontal },
];

// The most specific link that matches wins, so /admin/jobs/new lights "Post a job" only.
function activeHref(pathname: string): string | undefined {
  return links
    .map((l) => l.href)
    .filter((href) => pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`)))
    .sort((a, b) => b.length - a.length)[0];
}

function SidebarLinks({
  collapsed,
  active,
  onNavigate,
}: {
  collapsed: boolean;
  active: string | undefined;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col justify-between gap-4">
      <ul className="space-y-1">
        {links.map(({ href, label, icon: Icon }) => {
          const isActive = href === active;
          return (
            <li key={href}>
              <Link
                href={href}
                title={collapsed ? label : undefined}
                aria-current={isActive ? "page" : undefined}
                onClick={onNavigate}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                  collapsed ? "justify-center px-0" : ""
                } ${
                  isActive
                    ? "bg-fg text-canvas font-semibold"
                    : "text-subtle hover:bg-canvas hover:text-fg"
                }`}
              >
                <Icon size={18} aria-hidden className="shrink-0" />
                <span className={collapsed ? "sr-only" : "truncate"}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="border-line border-t pt-3">
        <Link
          href="/"
          title={collapsed ? "View live site" : undefined}
          onClick={onNavigate}
          className={`text-subtle hover:bg-canvas hover:text-fg flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
            collapsed ? "justify-center px-0" : ""
          }`}
        >
          <ExternalLink size={18} aria-hidden className="shrink-0" />
          <span className={collapsed ? "sr-only" : "truncate"}>View site</span>
        </Link>
      </div>
    </div>
  );
}

export default function AdminShell({
  headerActions,
  children,
}: {
  headerActions: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const active = activeHref(pathname);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  function handleHamburgerClick() {
    if (typeof window !== "undefined" && window.matchMedia("(min-width: 64rem)").matches) {
      setDesktopCollapsed((prev) => !prev);
    } else {
      setMobileOpen((prev) => !prev);
    }
  }

  return (
    <div className="bg-canvas min-h-dvh">
      <header className="border-line bg-surface/95 sticky top-0 z-40 h-16 border-b backdrop-blur">
        <div className="flex h-full w-full items-center gap-3 px-4 sm:px-5">
          <button
            type="button"
            onClick={handleHamburgerClick}
            aria-label={
              mobileOpen || !desktopCollapsed ? "Toggle admin sidebar" : "Expand admin sidebar"
            }
            aria-expanded={mobileOpen || !desktopCollapsed}
            aria-controls="admin-sidebar"
            className="text-fg hover:bg-canvas grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-colors"
          >
            {mobileOpen ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
          </button>

          <Link href="/admin" className="flex shrink-0 items-center gap-2.5">
            <BrandLogo size={30} />
            <span className="text-fg text-[16px] font-semibold whitespace-nowrap">
              Job Space <span className="text-subtle font-normal">Admin</span>
            </span>
          </Link>

          <div className="ml-auto flex shrink-0 items-center gap-1">{headerActions}</div>
        </div>
      </header>

      {mobileOpen && (
        <div
          aria-hidden
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 top-16 z-40 bg-black/40 lg:hidden"
        />
      )}

      {mobileOpen && (
        <aside
          aria-label="Admin navigation"
          className="border-line bg-surface fixed top-16 bottom-0 left-0 z-50 w-64 overflow-y-auto border-r p-3 shadow-xl lg:hidden"
        >
          <SidebarLinks collapsed={false} active={active} onNavigate={() => setMobileOpen(false)} />
        </aside>
      )}

      <div className="flex min-h-[calc(100dvh-4rem)] w-full">
        <aside
          id="admin-sidebar"
          aria-label="Admin sidebar"
          className={`border-line bg-surface sticky top-16 hidden h-[calc(100dvh-4rem)] shrink-0 overflow-y-auto border-r p-3 transition-[width] duration-200 lg:block ${
            desktopCollapsed ? "w-[72px]" : "w-60"
          }`}
        >
          <SidebarLinks collapsed={desktopCollapsed} active={active} />
        </aside>

        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
          <div className="mx-auto w-full max-w-[1360px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
