import SiteHeader from "@/components/layout/SiteHeader";
import BackButton from "@/components/ui/BackButton";
import BottomNav from "@/components/layout/BottomNav";

export type LegalSection = { heading: string; body?: string; points?: string[] };

type Props = {
  title: string;
  lastUpdated: string;
  sections: LegalSection[];
  contactEmail: string;
  draftNote?: string;
};

export default function LegalPage({
  title,
  lastUpdated,
  sections,
  contactEmail,
  draftNote,
}: Props) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 pt-4 pb-28 md:px-6 md:pt-8 md:pb-16">
        <BackButton className="h-9" />
        <h1 className="text-fg text-[34px] leading-tight font-bold tracking-tight md:mt-4">
          {title}
        </h1>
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
