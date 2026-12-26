"use client";

import { useRouter } from "next/navigation";
import { openAssessmentWindow } from "./assessment-window";
import { ArrowUpRight } from "lucide-react";

export default function LaunchAssessment({ url, resultPath, providerReturn }: { url: string; resultPath: string; providerReturn: boolean }) {
  const router = useRouter();
  return (
    <>
      <a href={url} target={providerReturn ? "_self" : "_blank"} rel="noopener noreferrer" referrerPolicy="no-referrer" onClick={(event) => {
        if (providerReturn || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (openAssessmentWindow(url, resultPath)) {
          event.preventDefault();
          router.replace(resultPath);
        }
      }} className="bg-accent mt-6 flex h-13 items-center justify-center gap-2 rounded-2xl text-[17px] font-semibold text-white">
        Start qualification round <ArrowUpRight size={18} aria-hidden />
      </a>
      <p className="text-subtle mt-3 text-sm leading-relaxed">{providerReturn ? "You will return to Job Space when the assessment is submitted." : "The assessment opens in a separate tab. Job Space checks for submission and returns you to the result when possible."}</p>
    </>
  );
}
