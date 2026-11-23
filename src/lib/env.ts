import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url(),
  /** Optional read replica. Public read traffic goes here when set. */
  DATABASE_READ_URL: z.url().optional(),
  /** Max connections per server instance. Keep small on serverless. */
  DB_POOL_MAX: z.coerce.number().int().min(1).max(100).default(10),
  DIRECT_URL: z.url().optional(),
  ADMIN_API_KEY: z.string().min(32, "ADMIN_API_KEY must be at least 32 characters"),
  /** Admin portal sign in. Both must be set or the admin login stays closed. */
  ADMIN_EMAIL: z
    .union([z.email(), z.literal("")])
    .optional()
    .transform((v) => v || undefined),
  /** From: npm run admin:password -- "your password". Never the password itself. */
  ADMIN_PASSWORD_HASH: z
    .string()
    .regex(/^(scrypt:[\w-]+:[\w-]+)?$/, "ADMIN_PASSWORD_HASH must come from npm run admin:password")
    .optional()
    .transform((v) => v || undefined),
  /** Signs login sessions and one-time codes. Required in production. */
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters").optional(),
  /** Set to "true" only to show sign in codes on screen when no SMS provider is connected. */
  SHOW_DEV_OTP: z.enum(["true", "false"]).optional(),
  /** Google sign in. Both set turns the Google button on. */
  GOOGLE_CLIENT_ID: z
    .string()
    .optional()
    .transform((v) => v || undefined),
  GOOGLE_CLIENT_SECRET: z
    .string()
    .optional()
    .transform((v) => v || undefined),
  /** LinkedIn sign in (OpenID Connect). Both set turns the LinkedIn button on. */
  LINKEDIN_CLIENT_ID: z
    .string()
    .optional()
    .transform((v) => v || undefined),
  LINKEDIN_CLIENT_SECRET: z
    .string()
    .optional()
    .transform((v) => v || undefined),
  /** Public site address, for example https://jobs.pwskills.com. Used for sign in redirect links. */
  APP_URL: z
    .union([z.url(), z.literal("")])
    .optional()
    .transform((v) => v || undefined),
  /** LineupX link for the online Qualification round. Shown only inside the round's time window. */
  LINEUPX_TEST_URL: z.url().optional(),
  /**
   * LineupX Coding Profiles Sync. The SSO key comes from LineupX Settings > SSO Integration.
   * It can also sign students in on LineupX: keep it in the server's secrets only.
   */
  LINEUPX_SSO_KEY: z
    .string()
    .optional()
    .transform((v) => v || undefined),
  LINEUPX_AGENCY_ID: z.string().default("67ff9ec979997e26a6ab2d83"),
  /**
   * LineupX test ids for the Qualification rounds (24 hex characters, from the LineupX admin
   * address bar after /assessmentsV4/detail/). Set one and that round gets a test link per
   * learner and its result from LineupX. Unset, LINEUPX_TEST_URL and admin results are used.
   */
  LINEUPX_ONLINE_TEST_ID: z
    .string()
    .regex(/^[a-f0-9]{24}$/i, "A LineupX test id is 24 hex characters")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  LINEUPX_CENTRE_TEST_ID: z
    .string()
    .regex(/^[a-f0-9]{24}$/i, "A LineupX test id is 24 hex characters")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  /** Point at LineupX's offline stub (http://127.0.0.1:8765) to test without touching LineupX. */
  LINEUPX_API_URL: z.url().default("https://apiv4.lineupx.com"),
  /** Bearer secret for scheduled jobs (/api/cron/*). Unset turns them off. */
  CRON_SECRET: z
    .string()
    .min(32)
    .optional()
    .or(z.literal("").transform(() => undefined)),
  /**
   * Local testing only: adds an online round slot this many minutes from now, and lets an
   * account book it even with a Level 3 passport or inside the 14 day wait. Ignored in
   * production builds.
   */
  QUICK_TEST_SLOT_MINUTES: z.coerce
    .number()
    .int()
    .min(2)
    .max(60)
    .optional()
    .or(z.literal("").transform(() => undefined)),
  /** LineupX link for the free mock round. */
  LINEUPX_MOCK_URL: z.url().optional(),
  /** Private S3 bucket for resumes. Unset means files stay in Postgres (local development). */
  S3_BUCKET: z.string().min(3).optional(),
  S3_REGION: z.string().default("ap-south-1"),
  /**
   * Proxies in front of the app that add to X-Forwarded-For: 1 for an AWS load
   * balancer, 2 with CloudFront in front of it, 0 when reached directly. Per-IP
   * rate limits read the visitor's IP from the entry these proxies added.
   */
  TRUSTED_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:", z.flattenError(parsed.error).fieldErrors);
  throw new Error("Invalid environment variables. Check your .env file.");
}

export const env = parsed.data;

if (env.NODE_ENV === "production" && !env.SESSION_SECRET) {
  throw new Error(
    "SESSION_SECRET is required in production. Generate one with: openssl rand -hex 32",
  );
}

/**
 * Secret for sessions and codes. In development it falls back to one derived from
 * ADMIN_API_KEY so the app runs before SESSION_SECRET is added.
 */
export const sessionSecret: string =
  env.SESSION_SECRET ?? createHash("sha256").update(`session:${env.ADMIN_API_KEY}`).digest("hex");

/** Codes appear on screen only in development, or when explicitly turned on. */
export const showDevOtp = env.NODE_ENV !== "production" || env.SHOW_DEV_OTP === "true";

/** Minutes ahead of the test slot, or undefined. Never on in a production build. */
export const quickTestSlotMinutes =
  env.NODE_ENV === "production" ? undefined : env.QUICK_TEST_SLOT_MINUTES;
