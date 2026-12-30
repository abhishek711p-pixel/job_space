import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import { formatCmsTemplate } from "@/lib/cms/helpers";

export const metadata: Metadata = {
  alternates: { canonical: "/privacy" },
  title: "Privacy Policy | Job Space by PW Skills",
  description: "What Job Space collects, how it is used, who sees it and how long it is kept.",
};

export default async function PrivacyPage() {
  const cms = await getPublishedCmsConfig();
  const l = cms.content.legal;
  const sections = l.privacySections.map((s) => ({
    heading: s.heading,
    body: s.body ? formatCmsTemplate(s.body, cms) : undefined,
    points: s.points?.map((p) => formatCmsTemplate(p, cms)),
  }));

  return (
    <LegalPage
      title={l.privacyTitle}
      lastUpdated={l.privacyUpdated}
      sections={sections}
      contactEmail={cms.content.footer.supportEmail}
      draftNote={l.privacyNote || undefined}
    />
  );
}
