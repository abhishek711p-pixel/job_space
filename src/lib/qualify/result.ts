/** What the result page shows for a round. Pure, so it is unit tested. */

export type ResultKind = "pending" | "cleared" | "not_cleared" | "absent" | "cancelled";

type Status = "BOOKED" | "CANCELLED" | "ABSENT" | "RESULT_DECLARED";

export function resultKind(status: Status, level: number | null): ResultKind {
  if (status === "CANCELLED") return "cancelled";
  if (status === "ABSENT") return "absent";
  if (status === "RESULT_DECLARED") return level !== null ? "cleared" : "not_cleared";
  return "pending";
}

/** Areas under the pass mark, weakest first. These are what to work on before the next round. */
export function weakAreas(
  areas: { label: string; score: number }[],
  passMark: number,
  max = 2,
): string[] {
  return areas
    .filter((a) => a.score < passMark)
    .sort((a, b) => a.score - b.score)
    .slice(0, max)
    .map((a) => a.label);
}

/** "Aptitude", "Aptitude and Communication", "A, B and C". */
export function joinLabels(labels: string[]): string {
  if (labels.length <= 1) return labels[0] ?? "";
  return `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
}
