import Link from "next/link";
import { cacheLife } from "next/cache";

const columns = [
  {
    title: "Candidates",
    links: [
      { label: "Browse jobs", href: "/jobs" },
      { label: "PW JOB Passport", href: "/passport" },
      { label: "How it works", href: "/#how-heading" },
      { label: "My space", href: "/profile" },
    ],
  },
  {
    title: "Employers",
    links: [
      { label: "Hire HUNTERs", href: "/recruiters" },
      { label: "Post a job", href: "/recruiters" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Terms of Service", href: "/terms" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "pwskills.com", href: "https://pwskills.com" },
      { label: "support@pwskills.com", href: "mailto:support@pwskills.com" },
    ],
  },
];

type FooterProps = {
  /** Pages with a fixed bottom bar (job page Apply bar) need room so nothing hides behind it. */
  reserveBottomBar?: boolean;
};

export default async function Footer({ reserveBottomBar = false }: FooterProps) {
  "use cache";
  cacheLife("days");
  const year = new Date().getFullYear();

  return (
    <footer
      className={`bg-ink text-ink-fg ${reserveBottomBar ? "pb-[calc(5.5rem+env(safe-area-inset-bottom))]" : ""}`}
    >
      <div className="mx-auto max-w-6xl px-4 py-14 md:px-6">
        <div className="flex items-center gap-2.5">
          <span className="bg-ink-fg text-ink grid h-9 w-9 place-items-center rounded-full text-[11px] font-bold">
            PW
          </span>
          <span className="text-[17px] font-semibold">Job Space</span>
        </div>
        <p className="mt-5 max-w-sm text-2xl leading-snug">
          Search freely. <strong className="font-bold">Prove it once.</strong>
          <br />
          Get hired on evidence.
        </p>

        <div className="mt-10 grid grid-cols-2 gap-8 md:grid-cols-3">
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="text-[15px] font-semibold">{col.title}</p>
              <ul className="mt-4 space-y-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-ink-fg/70 hover:text-ink-fg text-[15px] transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="border-ink-fg/15 text-ink-fg/60 mt-12 flex flex-col gap-2 border-t pt-6 text-sm md:flex-row md:justify-between">
          <p>© {year} PW Skills</p>
          <p>Qualification rounds run on LineupX</p>
        </div>
      </div>
    </footer>
  );
}
