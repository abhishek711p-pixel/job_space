/** Shared helpers for showing the signed in user. */

export function initialsOf(name: string | null | undefined): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

/** The basics every application needs. */
export function isProfileComplete(user: {
  name: string | null;
  email: string | null;
  careerStage: string | null;
}): boolean {
  return Boolean(user.name && user.email && user.careerStage);
}
