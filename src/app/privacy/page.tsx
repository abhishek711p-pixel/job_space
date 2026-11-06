import type { Metadata } from "next";
import LegalPage, { type LegalSection } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy | Job Space by PW Skills",
  description: "What Job Space collects, how it is used, who sees it and how long it is kept.",
};

const sections: LegalSection[] = [
  {
    heading: "What we collect",
    points: [
      "Account details: name, phone, email.",
      "Profile and resume content you add.",
      "Round data: answers, scores, and proctoring video and logs from LineupX.",
      "Usage: searches, saved jobs, applications.",
    ],
  },
  {
    heading: "How we use it",
    points: [
      "To show jobs that fit and send applications you choose to make.",
      "To score rounds and issue passports.",
      "To suggest courses for gaps in your report.",
    ],
  },
  {
    heading: "Who sees it",
    body: "Employers see your profile and resume only for jobs you apply to. They also see your passport number, scores and verified skills. They never see attempts you didn't clear or proctoring video.",
  },
  {
    heading: "How long we keep it",
    body: "Proctoring video is deleted 90 days after scoring. Account data is kept until you delete your account.",
  },
  {
    heading: "Your choices",
    points: [
      "Download or delete your data from My space.",
      "Withdraw an application any time.",
      "Turn off course suggestions.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      lastUpdated="1 October 2026"
      sections={sections}
      contactEmail="support@pwskills.com"
      draftNote="Prototype text for design review. Final text needs legal approval."
    />
  );
}
