import Link from "@/components/ui/Link";
import { cacheLife } from "next/cache";
import BrandLogo from "@/components/layout/BrandLogo";

const columns = [
  {
    title: "Candidates",
    links: [
      { label: "Browse jobs", href: "/jobs" },
      { label: "PW Job Passport", href: "/passport" },
      { label: "How it works", href: "/#how" },
      { label: "My space", href: "/profile" },
    ],
  },
  {
    title: "Documentation",
    links: [
      { label: "Terms of Service", href: "/terms" },
      { label: "Privacy Policy", href: "/privacy" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "pwskills.com", href: "https://pwskills.com" },
      { label: "support@pwskills.com", href: "mailto:support@pwskills.com" },
    ],
  },
];

type FooterProps = {
  reserveBottomBar?: boolean;
};

export default async function Footer({ reserveBottomBar = false }: FooterProps) {
  "use cache";
  cacheLife("days");
  const year = new Date().getFullYear();

  return (
    <footer
      className={`bg-ink text-ink-fg ${reserveBottomBar ? "pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-0" : ""}`}
    >
      <div className="mx-auto max-w-6xl px-4 pt-4 pb-1.5 md:px-6 md:pt-5 md:pb-2">
        <div className="flex flex-col gap-1.5 md:flex-row md:items-center md:justify-between md:gap-6">
          <div className="flex items-center gap-2">
            <BrandLogo size={28} className="text-ink-fg" />
            <span className="text-[15px] font-semibold">Job Space</span>
          </div>
          <p className="text-[14px] leading-snug md:text-[15px]">
            Search freely. <strong className="font-bold">Prove it once.</strong> Get hired on
            evidence.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3.5 md:mt-4 md:grid-cols-3 md:gap-6">
          {columns.map((col, i) => (
            <nav
              key={col.title}
              aria-label={col.title}
              className={i === 2 ? "col-span-2 md:col-span-1" : ""}
            >
              <p className="text-[13px] font-semibold">{col.title}</p>
              <ul
                className={
                  i === 2
                    ? "mt-1 flex flex-wrap gap-x-5 gap-y-0.5 md:block md:space-y-0.5"
                    : "mt-1 space-y-0.5"
                }
              >
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-ink-fg/70 hover:text-ink-fg inline-flex min-h-8 items-center text-[13px] transition-colors md:min-h-0"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="border-ink-fg/15 text-ink-fg/60 mt-3.5 flex flex-col gap-0.5 border-t py-2.5 text-[12px] md:mt-4 md:flex-row md:justify-between">
          <p>© {year} PW Skills</p>
          <p>Proctored qualification rounds</p>
        </div>
      </div>
    </footer>
  );
}
