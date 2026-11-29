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
      <div className="mx-auto max-w-6xl px-4 py-7 md:px-6 md:py-8">
        <div className="flex items-center gap-2.5">
          <BrandLogo size={34} className="text-ink-fg" />
          <span className="text-[17px] font-semibold">Job Space</span>
        </div>
        <p className="mt-3 max-w-sm text-[17px] leading-snug">
          Search freely. <strong className="font-bold">Prove it once.</strong>
          <br />
          Get hired on evidence.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 md:mt-6 md:grid-cols-3 md:gap-8">
          {columns.map((col) => (
            <nav
              key={col.title}
              aria-label={col.title}
              className={col.title === "Company" ? "col-span-2 md:col-span-1" : undefined}
            >
              <p className="text-sm font-semibold">{col.title}</p>
              <ul
                className={`mt-2 ${
                  col.title === "Company"
                    ? "flex flex-wrap gap-x-6 gap-y-1 md:block md:space-y-0.5"
                    : "space-y-0.5"
                }`}
              >
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-ink-fg/70 hover:text-ink-fg inline-block py-1 text-sm transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="border-ink-fg/15 text-ink-fg/60 mt-6 flex flex-col gap-1 border-t pt-4 text-sm md:flex-row md:justify-between">
          <p>© {year} PW Skills</p>
          <p>Qualification rounds run on LineupX</p>
        </div>
      </div>
    </footer>
  );
}
