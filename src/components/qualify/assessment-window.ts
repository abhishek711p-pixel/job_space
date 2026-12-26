"use client";

let activeAssessment: { window: Window; resultPath: string } | null = null;

export function openAssessmentWindow(url: string, resultPath: string): boolean {
  const assessment = window.open("about:blank", "_blank");
  if (!assessment) return false;
  // Keep a handle for returning to Job Space but prevent the external site accessing its opener.
  assessment.opener = null;
  activeAssessment = { window: assessment, resultPath };
  assessment.location.replace(url);
  return true;
}

export function hasAssessmentWindow(resultPath: string): boolean {
  return activeAssessment?.resultPath === resultPath;
}

export function finishAssessmentWindow(resultPath: string) {
  if (activeAssessment?.resultPath !== resultPath) return;
  const assessment = activeAssessment.window;
  activeAssessment = null;
  try {
    if (!assessment.closed) assessment.close();
    window.focus();
  } catch {
    // The browser may have isolated the external window. The result page stays open.
  }
}
