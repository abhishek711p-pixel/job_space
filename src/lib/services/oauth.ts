import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { PROVIDER_ENUM, type ProviderId } from "@/lib/auth/oauth";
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

  // Stored for reference only; avatars show an uploaded photo or the initials. It refreshes on each sign-in.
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

/**
 * A first Google or LinkedIn sign-in creates the account straight away: name,
 * verified email and picture come from the provider, and no mobile number is
 * needed. The learner goes on to add their resume like any new account.
 */
export async function createOAuthUser(
  provider: ProviderId,
  profile: OAuthProfile,
): Promise<OAuthUser> {
  const create = (email: string | null) =>
    prisma.user.create({
      data: {
        email,
        emailVerifiedAt: email ? new Date() : null,
        name: profile.name,
        oauthPhotoUrl: profile.picture,
        oauthAccounts: {
          create: {
            provider: PROVIDER_ENUM[provider],
            providerAccountId: profile.sub,
            email: profile.email,
          },
        },
      },
      select: userFields,
    });

  let user;
  try {
    user = await create(profile.email);
  } catch (err) {
    if (!isUniqueError(err)) throw err;
    // The same sign-in finished twice at once: use the account the other one made.
    const again = await findOAuthUser(provider, profile);
    if (again) return again;
    // The email sits unverified on another account; this account starts without it.
    user = await create(null);
  }
  return { userId: user.id, sessionVersion: user.sessionVersion, hasName: Boolean(user.name) };
}
