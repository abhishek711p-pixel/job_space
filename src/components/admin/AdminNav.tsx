"use client";

import Link from "@/components/ui/Link";
import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Briefcase,
  ChevronDown,
  ClipboardCheck,
  ExternalLink,
  FolderKanban,
  FileText,
  Inbox,
  LayoutDashboard,
  MapPin,
  Menu,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import BrandLogo from "@/components/layout/BrandLogo";
import { CMS_CATEGORIES, DEFAULT_CMS_SECTION, resolveCmsSection } from "@/lib/cms/registry";

const CONTENT_HREF = "/admin/cms";

const links = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/jobs", label: "Jobs", icon: Briefcase },
  { href: "/admin/jobs/drafts", label: "Saved drafts", icon: FileText },
  { href: "/admin/applications", label: "Applications", icon: Inbox },
  { href: "/admin/rounds", label: "Rounds", icon: ClipboardCheck },
  { href: "/admin/learners", label: "Users & learners", icon: Users },
  { href: "/admin/categories", label: "Categories", icon: FolderKanban },
  { href: "/admin/centres", label: "Centres", icon: MapPin },
  { href: CONTENT_HREF, label: "Content", icon: SlidersHorizontal },
];

type ContentToggleState = { route: string; open: boolean } | null;

// The most specific section stays active on detail and create pages.
function activeHref(pathname: string): string | undefined {
  return links
    .map((l) => l.href)
    .filter((href) => pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`)))
    .sort((a, b) => b.length - a.length)[0];
}

function ContentRowButton({
  collapsed,
  isOnContent,
  showSubmenu,
  submenuId,
  onClick,
}: {
  collapsed: boolean;
  isOnContent: boolean;
  showSubmenu: boolean;
  submenuId: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={collapsed ? "Content" : undefined}
      aria-expanded={showSubmenu}
      aria-controls={submenuId}
      className={`flex min-h-10 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium whitespace-nowrap transition-colors ${
        collapsed ? "justify-center px-0" : "justify-between"
      } ${
        isOnContent
          ? showSubmenu
            ? "bg-fg/10 text-fg font-semibold"
            : "bg-accent-soft text-fg font-semibold"
          : "text-subtle hover:bg-canvas hover:text-fg"
      }`}
    >
      <span className={`flex min-w-0 items-center gap-3 ${collapsed ? "justify-center" : ""}`}>
        <SlidersHorizontal size={18} aria-hidden className="shrink-0" />
        <span className={collapsed ? "sr-only" : "truncate"}>Content</span>
      </span>
      {!collapsed && (
        <ChevronDown
          size={16}
          aria-hidden
          className={`shrink-0 transition-transform duration-200 ${
            showSubmenu ? "rotate-180" : ""
          }`}
        />
      )}
    </button>
  );
}

function ContentNavGroup({
  idPrefix,
  collapsed,
  active,
  contentToggle,
  onContentToggle,
  onNavigate,
}: {
  idPrefix: string;
  collapsed: boolean;
  active: string | undefined;
  contentToggle: ContentToggleState;
  onContentToggle: (next: ContentToggleState) => void;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isOnContent = active === CONTENT_HREF;
  const activeSection = isOnContent ? resolveCmsSection(searchParams.get("section")) : null;
  const isExpanded = contentToggle?.route === pathname ? contentToggle.open : isOnContent;
  const showSubmenu = !collapsed && isExpanded;
  const submenuId = `${idPrefix}-content-submenu`;

  function handleContentClick() {
    if (!isOnContent) {
      onContentToggle({ route: CONTENT_HREF, open: true });
      router.push(`${CONTENT_HREF}?section=${DEFAULT_CMS_SECTION}`);
    } else {
      onContentToggle({ route: pathname, open: !isExpanded });
    }
  }

  return (
    <li>
      <ContentRowButton
        collapsed={collapsed}
        isOnContent={isOnContent}
        showSubmenu={showSubmenu}
        submenuId={submenuId}
        onClick={handleContentClick}
      />

      {showSubmenu && (
        <nav
          id={submenuId}
          aria-label="Content sections"
          className="border-line bg-fg/[0.04] mt-1.5 ml-2.5 rounded-lg border p-2"
        >
          <ul className="space-y-0.5">
            {CMS_CATEGORIES.map(({ id, label, icon: Icon }) => {
              const isSectionActive = isOnContent && activeSection === id;
              return (
                <li key={id}>
                  <Link
                    href={`${CONTENT_HREF}?section=${id}`}
                    aria-current={isSectionActive ? "page" : undefined}
                    onClick={onNavigate}
                    className={`flex min-h-10 items-center gap-2 rounded-xl px-2.5 py-2 text-[13px] leading-snug font-medium transition-colors ${
                      isSectionActive
                        ? "bg-accent-soft text-fg font-semibold"
                        : "text-subtle hover:bg-fg/[0.08] hover:text-fg"
                    }`}
                  >
                    <Icon size={16} aria-hidden className="shrink-0" />
                    <span>{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </li>
  );
}

function SidebarLinks({
  idPrefix,
  collapsed,
  active,
  contentToggle,
  onContentToggle,
  onNavigate,
}: {
  idPrefix: string;
  collapsed: boolean;
  active: string | undefined;
  contentToggle: ContentToggleState;
  onContentToggle: (next: ContentToggleState) => void;
  onNavigate?: () => void;
}) {
  function handleOtherLinkClick() {
    onContentToggle(null);
    onNavigate?.();
  }

  return (
    <div className="flex h-full flex-col justify-between gap-4">
      <ul className="space-y-1">
        {links.map(({ href, label, icon: Icon }) => {
          const group = href === "/admin" ? "Workspace" : href === "/admin/jobs" ? "Recruitment" : href === "/admin/rounds" ? "Qualification" : href === "/admin/categories" ? "Settings" : null;
          const heading = group && !collapsed;
          if (href === CONTENT_HREF) {
            return (
              <Suspense
                key={href}
                fallback={
                  <li>
                    <ContentRowButton
                      collapsed={collapsed}
                      isOnContent={active === CONTENT_HREF}
                      showSubmenu={false}
                      submenuId={`${idPrefix}-content-submenu`}
                    />
                  </li>
                }
              >
                <ContentNavGroup
                  idPrefix={idPrefix}
                  collapsed={collapsed}
                  active={active}
                  contentToggle={contentToggle}
                  onContentToggle={onContentToggle}
                  onNavigate={onNavigate}
                />
              </Suspense>
            );
          }

          const isActive = href === active;
          return (
            <li key={href}>
              {heading && <div className="text-subtle px-3 pt-4 pb-1 text-[11px] font-semibold uppercase tracking-wider">{group}</div>}
              <Link
                href={href}
                title={collapsed ? label : undefined}
                aria-current={isActive ? "page" : undefined}
                onClick={handleOtherLinkClick}
                className={`flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                  collapsed ? "justify-center px-0" : ""
                } ${
                  isActive
                    ? "bg-accent-soft text-fg font-semibold"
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
          onClick={handleOtherLinkClick}
          className={`text-subtle hover:bg-canvas hover:text-fg flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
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
  const [contentToggle, setContentToggle] = useState<ContentToggleState>(null);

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
      <header className="border-line bg-surface fixed inset-x-0 top-0 z-40 h-16 border-b">
        <div className="flex h-full w-full items-center gap-2 px-3 sm:gap-3 sm:px-5">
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
              Job Space{" "}
              <span className="text-subtle hidden font-normal min-[400px]:inline">Admin</span>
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
          <SidebarLinks
            idPrefix="mobile"
            collapsed={false}
            active={active}
            contentToggle={contentToggle}
            onContentToggle={setContentToggle}
            onNavigate={() => setMobileOpen(false)}
          />
        </aside>
      )}

      <div className="flex min-h-dvh w-full pt-16">
        <aside
          id="admin-sidebar"
          aria-label="Admin sidebar"
          className={`border-line bg-surface sticky top-16 hidden h-[calc(100dvh-4rem)] shrink-0 overflow-y-auto border-r p-3 transition-[width] duration-200 lg:block ${
            desktopCollapsed ? "w-[72px]" : "w-56"
          }`}
        >
          <SidebarLinks
            idPrefix="desktop"
            collapsed={desktopCollapsed}
            active={active}
            contentToggle={contentToggle}
            onContentToggle={setContentToggle}
          />
        </aside>

        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-[1440px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
