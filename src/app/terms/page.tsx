import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import { formatCmsTemplate } from "@/lib/cms/helpers";

export const metadata: Metadata = {
  alternates: { canonical: "/terms" },
  title: "Terms of Service | Job Space by PW Skills",
  description:
    "The terms for searching, creating an account, taking rounds and applying on Job Space.",
};

export default async function TermsPage() {
  const cms = await getPublishedCmsConfig();
  const l = cms.content.legal;
  const sections = l.termsSections.map((s) => ({
    heading: s.heading,
    body: s.body ? formatCmsTemplate(s.body, cms) : undefined,
    points: s.points?.map((p) => formatCmsTemplate(p, cms)),
  }));

  return (
    <LegalPage
      title={l.termsTitle}
      lastUpdated={l.termsUpdated}
      sections={sections}
      contactEmail={cms.content.footer.supportEmail}
      draftNote={l.termsNote || undefined}
    />
  );
}
