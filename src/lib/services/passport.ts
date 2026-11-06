import "server-only";
import type { PassportView } from "@/lib/passport/types";

/**
 * The signed in user's passport, built from their best Qualification round.
 * Round results aren't stored yet (booking and rounds come next), so every
 * account returns null and sees the "take your first round" screen.
 */
export async function getUserPassport(userId: string): Promise<PassportView | null> {
  void userId; // used once round results are stored
  return null;
}
