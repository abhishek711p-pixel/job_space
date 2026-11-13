import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { PROVIDER_ENUM, type PendingOAuth, type ProviderId } from "@/lib/auth/oauth";
import type { OAuthProfile } from "@/lib/auth/oauth-profile";

export type OAuthUser = { userId: string; sessionVersion: number; hasName: boolean };

const userFields = { id: true, sessionVersion: true, name: true } as const;

function isUniqueError(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

/**
 * The account a Google or LinkedIn sign in belongs to, or null for someone new.
 * 1. This Google or LinkedIn identity was linked before.
 * 2. An account has this email and the email was verified, so it is the same person.
 * An unverified email on an account never links: anyone can type any email.
 */
export async function findOAuthUser(
  provider: ProviderId,
  profile: OAuthProfile,
): Promise<OAuthUser | null> {
  const linked = await prisma.oAuthAccount.findUnique({
    where: {
      provider_providerAccountId: {
        provider: PROVIDER_ENUM[provider],
        providerAccountId: profile.sub,
      },
    },
    select: { user: { select: userFields } },
  });
  const user =
    linked?.user ??
    (await prisma.user.findFirst({
      where: { email: profile.email, emailVerifiedAt: { not: null } },
      select: userFields,
    }));
  if (!user) return null;

  if (!linked) {
    await prisma.oAuthAccount
      .create({
        data: {
          provider: PROVIDER_ENUM[provider],
          providerAccountId: profile.sub,
          userId: user.id,
          email: profile.email,
        },
      })
      .catch((err) => {
        if (!isUniqueError(err)) throw err;
      });
  }
  return { userId: user.id, sessionVersion: user.sessionVersion, hasName: Boolean(user.name) };
}

/**
 * After the mobile number is verified: link the pending identity to that account,
 * and use the provider's verified email if the account has none yet.
 */
export async function linkPendingOAuth(userId: string, pending: PendingOAuth): Promise<void> {
  await prisma.oAuthAccount.createMany({
    data: [
      {
        provider: PROVIDER_ENUM[pending.provider],
        providerAccountId: pending.sub,
        userId,
        email: pending.email,
      },
    ],
    skipDuplicates: true,
  });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, emailVerifiedAt: true },
  });
  if (!user) return;

  if (user.email === pending.email) {
    if (!user.emailVerifiedAt) {
      await prisma.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() } });
    }
    return;
  }
  if (user.email) return; // Keep the email they chose; Google's is only used when there is none.

  await prisma.user
    .update({ where: { id: userId }, data: { email: pending.email, emailVerifiedAt: new Date() } })
    .catch((err) => {
      // Another account already uses this email. Leave it for the user to sort out on Me.
      if (!isUniqueError(err)) throw err;
    });
}
