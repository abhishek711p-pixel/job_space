import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import Guide from "../Guide";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import { passMarkPhrase } from "@/lib/constants";
import { reattemptWait } from "@/lib/qualify/rules";

const title = "How the PW Job Passport qualification round works";
export const metadata: Metadata = {
  title: title + " | Job Space",
  description: "Learn how to book a job’s qualification round, check the pass mark and use your PW Job Passport for eligible applications.",
  alternates: { canonical: "/guides/qualification-round" },
};

export default async function QualificationGuide() {
  const { levels, rules } = await getPublishedCmsConfig();
  return (
    <Guide title={title}>
      <p>Choose a role from <Link href="/jobs">Jobs</Link> and select Apply. Sign in and finish your profile. If you need to qualify for that role, the application takes you to its booking options.</p>
      <h2 className="text-xl font-semibold">Book the round for your job</h2>
      <p>The employer chooses the available test modes. For an online round, use a laptop or desktop with a working webcam. For a centre round, choose an available PW centre. Review the date, time and location before confirming your booking.</p>
      <h2 className="text-xl font-semibold">Check the pass mark</h2>
      <p>Your result is assessed against the level of the round you took. Check the job listing for its required level.</p>
      <ul className="space-y-2 rounded-xl border border-line bg-surface p-4">
        {levels.map(level => (
          <li key={level.level}><strong>Level {level.level}</strong> · {passMarkPhrase(level.level, levels)} · {level.where}</li>
        ))}
      </ul>
      <p>If you need to try again, you can book another eligible round {reattemptWait(rules.reattemptDays)}. Check your application for the next available slot.</p>
      <h2 className="text-xl font-semibold">Use your Passport</h2>
      <p>A valid Passport covers roles at its level or below. For example, a Level 2 Passport covers Level 1 and Level 2 jobs. Check the expiry date and remaining applications on your card before submitting.</p>
      <p>New Passports are valid for {rules.passportValidMonths} {rules.passportValidMonths === 1 ? "month" : "months"} and include {rules.applicationsPerPassport} {rules.applicationsPerPassport === 1 ? "application" : "applications"}. See a <Link href="/passport/sample">sample Passport</Link> to find your score, level and remaining applications. The employer reviews your application and decides who moves forward.</p>
    </Guide>
  );
}
