import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url(),
  DATABASE_READ_URL: z.url().optional(),
  DB_POOL_MAX: z.coerce.number().int().min(1).max(100).default(10),
  DIRECT_URL: z.url().optional(),
  ADMIN_API_KEY: z.string().min(32, "ADMIN_API_KEY must be at least 32 characters"),
  ADMIN_EMAIL: z
    .union([z.email(), z.literal("")])
    .optional()
    .transform((v) => v || undefined),
  ADMIN_PASSWORD_HASH: z
    .string()
    .regex(/^(scrypt:[\w-]+:[\w-]+)?$/, "ADMIN_PASSWORD_HASH must come from npm run admin:password")
    .optional()
    .transform((v) => v || undefined),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters").optional(),
  SHOW_DEV_OTP: z.enum(["true", "false"]).optional(),
  GOOGLE_CLIENT_ID: z
    .string()
    .optional()
    .transform((v) => v || undefined),
  GOOGLE_CLIENT_SECRET: z
    .string()
    .optional()
    .transform((v) => v || undefined),
  APP_URL: z
    .union([z.url(), z.literal("")])
    .optional()
    .transform((v) => v || undefined),
  LINEUPX_TEST_URL: z.url().optional(),
  // Signs learners in on LineupX: keep it in the server's secrets only.
  LINEUPX_SSO_KEY: z
    .string()
    .optional()
    .transform((v) => v || undefined),
  LINEUPX_AGENCY_ID: z.string().default("6a4df1ca6f7c2e57a6999e4f"),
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
  LINEUPX_APPROVED_TEST_IDS: z.string().default(""),
  LINEUPX_API_URL: z.url().default("https://apiv4.lineupx.com"),
  CRON_SECRET: z
    .string()
    .min(32)
    .optional()
    .or(z.literal("").transform(() => undefined)),
  QUICK_TEST_SLOT_MINUTES: z.coerce
    .number()
    .int()
    .min(2)
    .max(60)
    .optional()
    .or(z.literal("").transform(() => undefined)),
  LINEUPX_MOCK_URL: z.url().optional(),
  SMTP_HOST: z
    .string()
    .optional()
    .transform((v) => v || undefined),
  SMTP_PORT: z.coerce.number().int().default(587),
  SMTP_USER: z
    .string()
    .optional()
    .transform((v) => v || undefined),
  SMTP_PASS: z
    .string()
    .optional()
    .transform((v) => v || undefined),
  EMAIL_FROM: z
    .string()
    .optional()
    .transform((v) => v || undefined),
  S3_BUCKET: z.string().min(3).optional(),
  S3_REGION: z.string().default("ap-south-1"),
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

export const sessionSecret: string =
  env.SESSION_SECRET ?? createHash("sha256").update(`session:${env.ADMIN_API_KEY}`).digest("hex");

const testDatabaseHost = "ep-crimson-fire-bi8niruj.c-5.ap-southeast-1.aws.neon.tech";
export const showTestOtp =
  env.SHOW_DEV_OTP === "true" &&
  [env.DATABASE_URL, env.DIRECT_URL, env.DATABASE_READ_URL ?? env.DATABASE_URL].every(
    (url) =>
      url &&
      new URL(url).hostname.replace("-pooler.", ".") === testDatabaseHost,
  );
export const showDevOtp = env.NODE_ENV !== "production" || showTestOtp;

export const quickTestSlotMinutes =
  showTestOtp ? (env.QUICK_TEST_SLOT_MINUTES ?? 10)
    : env.NODE_ENV !== "production" ? env.QUICK_TEST_SLOT_MINUTES
    : undefined;
