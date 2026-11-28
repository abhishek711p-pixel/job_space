import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { PROVIDER_ENUM, type PendingOAuth, type ProviderId } from "@/lib/auth/oauth";
import type { OAuthProfile } from "@/lib/auth/oauth-profile";

type OAuthUser = { userId: string; sessionVersion: number; hasName: boolean };

const userFields = { id: true, sessionVersion: true, name: true } as const;

function isUniqueError(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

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

  // The sign-in picture is the fallback photo. It refreshes on each sign-in.
  if (profile.picture) {
    await prisma.user.update({ where: { id: user.id }, data: { oauthPhotoUrl: profile.picture } });
  }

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
  if (pending.picture) {
    await prisma.user.update({ where: { id: userId }, data: { oauthPhotoUrl: pending.picture } });
  }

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
  if (user.email) return;

  await prisma.user
    .update({ where: { id: userId }, data: { email: pending.email, emailVerifiedAt: new Date() } })
    .catch((err) => {
      if (!isUniqueError(err)) throw err;
    });
}
