/**
 * Skills on the passport: the ones it was issued with, then any the learner has
 * added to their resume or profile since, without repeats.
 */
export function mergeSkills(issued: string[], profile: string[], max = 40): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of [...issued, ...profile]) {
    const skill = raw.trim();
    const key = skill.toLowerCase();
    if (!skill || seen.has(key)) continue;
    seen.add(key);
    out.push(skill);
    if (out.length >= max) break;
  }
  return out;
}
