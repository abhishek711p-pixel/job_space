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
      <div className="mx-auto max-w-6xl px-4 pt-6 pb-2 md:px-6 md:pt-8 md:pb-4">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between md:gap-6">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={34} className="text-ink-fg" />
            <span className="text-[17px] font-semibold">Job Space</span>
          </div>
          <p className="text-lg leading-snug">
            Search freely. <strong className="font-bold">Prove it once.</strong> Get hired on
            evidence.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-8">
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="text-[15px] font-semibold">{col.title}</p>
              <ul className="mt-2 space-y-1.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-ink-fg/70 hover:text-ink-fg inline-flex min-h-9 items-center text-sm transition-colors md:min-h-0"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="border-ink-fg/15 text-ink-fg/60 mt-6 flex flex-col gap-1 border-t py-4 text-sm md:flex-row md:justify-between">
          <p>© {year} PW Skills</p>
          <p>Qualification rounds run on LineupX</p>
        </div>
      </div>
    </footer>
  );
}
