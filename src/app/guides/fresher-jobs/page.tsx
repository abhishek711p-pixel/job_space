import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import Guide from "../Guide";

const title = "How to apply for fresher jobs and internships";
export const metadata: Metadata = {
  title: title + " | Job Space by PW Skills",
  description: "Find entry-level roles, compare requirements, check your résumé and track your first job application on Job Space.",
  alternates: { canonical: "/guides/fresher-jobs" },
};

export default function FresherJobsGuide() {
  return (
    <Guide title={title}>
      <p>Start with <Link href="/jobs?experience=fresher">jobs open to freshers</Link>. If you want to learn on the job while studying, compare <Link href="/jobs?type=INTERNSHIP">internships</Link> too. A role can be both an internship and open to freshers.</p>
      <h2 className="text-xl font-semibold">Read the listing before applying</h2>
      <p>Check the location, work mode and experience range. A hybrid job may require office visits even when some work happens at home. For work from home, start with <Link href="/jobs?workMode=REMOTE">remote jobs</Link> and read the location requirements.</p>
      <p>Compare pay in the same units. A monthly stipend of ₹10,000 totals ₹1,20,000 over twelve months. Check the internship duration before estimating what you will earn. If pay or hours are missing, ask the employer before accepting an offer.</p>
      <h2 className="text-xl font-semibold">Show what you can do</h2>
      <p>Use an example from a class, project or internship. For a data role, explain what you did with a spreadsheet, what you checked and what you found. For a sales role, describe a customer question and how you answered it. Include skills you can explain in an interview.</p>
      <p>Choose Apply on the job page. Upload your résumé and review the extracted education, experience and skills. Correct any missing or misread entries before saving. Check that your contact details and notice period are current.</p>
      <h2 className="text-xl font-semibold">Check the next step</h2>
      <p>For applications on Job Space, check the required Passport level. If you need to qualify, follow the <Link href="/guides/qualification-round">job’s qualification steps</Link>. After submitting, open <Link href="/applications">Applications</Link> to check the status. If the listing directs you to the employer’s website, follow its application instructions.</p>
    </Guide>
  );
}
