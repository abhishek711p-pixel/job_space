import "server-only";
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url(),
  /** Optional read replica. Public read traffic goes here when set. */
  DATABASE_READ_URL: z.url().optional(),
  /** Max connections per server instance. Keep small on serverless. */
  DB_POOL_MAX: z.coerce.number().int().min(1).max(100).default(10),
  DIRECT_URL: z.url().optional(),
  ADMIN_API_KEY: z.string().min(32, "ADMIN_API_KEY must be at least 32 characters"),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:", z.flattenError(parsed.error).fieldErrors);
  throw new Error("Invalid environment variables. Check your .env file.");
}

export const env = parsed.data;
