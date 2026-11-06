import type { Metadata } from "next";
import LegalPage, { type LegalSection } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Terms of Service | Job Space by PW Skills",
  description:
    "The terms for searching, creating an account, taking rounds and applying on Job Space.",
};

const sections: LegalSection[] = [
  {
    heading: "Who we are",
    body: "Job Space is a job search and skills verification service run by PW Skills. These terms apply when you search, create an account, take a HUNTER Qualification round or skill round, or apply to a job.",
  },
  {
    heading: "Your account",
    points: [
      "Keep your profile and resume accurate.",
      "Keep your sign-in private. You're responsible for activity on your account.",
      "You must be 18 or older, or have a parent or guardian's consent.",
    ],
  },
  {
    heading: "HUNTER Qualification rounds",
    points: [
      "Rounds run on LineupX. Online rounds are proctored by camera, microphone and screen sharing. Centre rounds are supervised in person.",
      "Outside help, sharing questions or impersonation voids the attempt and may close your account.",
      "A PW JOB Passport is issued when you score 80 or more in every area.",
      "An online round earns an Online pass: up to 3 applications to jobs paying up to ₹5 LPA, valid for 1 month. A centre round earns a Centre pass: 10 applications to jobs at any salary, valid for 1 year.",
      "You can reattempt 14 days after an attempt. Reattempts never require a purchase.",
    ],
  },
  {
    heading: "Skill rounds",
    body: "Skills you clear in a skill round are added to your passport as verified. A skill round can be reattempted after 14 days.",
  },
  {
    heading: "Jobs and employers",
    body: "Every job on Job Space is listed by an employer verified by PW Skills. We don't guarantee interviews, offers or employment.",
  },
  {
    heading: "Courses",
    body: "Course suggestions are optional. Buying one doesn't change results or guarantee a job.",
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      lastUpdated="1 October 2026"
      sections={sections}
      contactEmail="support@pwskills.com"
      draftNote="Prototype text for design review. Final text needs legal approval."
    />
  );
}
