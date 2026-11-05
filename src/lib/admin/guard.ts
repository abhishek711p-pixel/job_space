import "server-only";

/**
 * The admin portal has no login yet, so it only opens in local development.
 * In production every admin page 404s and every admin action throws,
 * until OTP login with an admin role replaces this check.
 */
export function isAdminPortalEnabled(): boolean {
  return process.env.NODE_ENV !== "production";
}

export function assertAdminPortalEnabled(): void {
  if (!isAdminPortalEnabled()) {
    throw new Error("Admin portal is disabled in production until admin login is added.");
  }
}
