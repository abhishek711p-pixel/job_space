import MobileHeader from "@/components/layout/MobileHeader";
import BottomNav from "@/components/layout/BottomNav";

export type LegalSection = { heading: string; body?: string; points?: string[] };

type Props = {
  title: string;
  lastUpdated: string;
  sections: LegalSection[];
  contactEmail: string;
  /** Shown under the content while the text awaits legal sign off. */
  draftNote?: string;
};

/** Plain, readable layout for Privacy Policy, Terms of Service and similar pages. */
export default function LegalPage({
  title,
  lastUpdated,
  sections,
  contactEmail,
  draftNote,
}: Props) {
  return (
    <>
      <MobileHeader />
      <main className="mx-auto max-w-2xl px-4 pt-8 pb-32">
        <h1 className="text-fg text-[34px] leading-tight font-bold tracking-tight">{title}</h1>
        <p className="text-subtle mt-2 text-[17px]">Last updated {lastUpdated}</p>

        {sections.map((section) => (
          <section key={section.heading} className="mt-10">
            <h2 className="text-fg text-[21px] font-bold">{section.heading}</h2>
            {section.body && (
              <p className="text-fg/80 mt-3 text-[17px] leading-relaxed">{section.body}</p>
            )}
            {section.points && (
              <ul className="text-fg/80 marker:text-fg/70 mt-3 list-disc space-y-3 pl-7 text-[17px] leading-relaxed">
                {section.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <section className="mt-10">
          <h2 className="text-fg text-[21px] font-bold">Contact</h2>
          <a
            href={`mailto:${contactEmail}`}
            className="text-fg/80 hover:text-fg mt-3 inline-block text-[17px] underline-offset-4 hover:underline"
          >
            {contactEmail}
          </a>
        </section>

        {draftNote && <p className="text-subtle mt-12 text-sm leading-relaxed">{draftNote}</p>}
      </main>
      <BottomNav />
    </>
  );
}
