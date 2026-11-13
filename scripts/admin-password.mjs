// Prints an ADMIN_PASSWORD_HASH line for .env. Same format as src/lib/admin/password.ts.
// Usage: npm run admin:password -- "your password"
import { randomBytes, scryptSync } from "node:crypto";

const password = process.argv[2];
if (!password) {
  console.error('Usage: npm run admin:password -- "your password"');
  process.exit(1);
}
if (password.length < 12) {
  console.warn("Warning: use 12 or more characters for a production admin password.");
}
const salt = randomBytes(16);
const key = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
console.log(
  `ADMIN_PASSWORD_HASH=scrypt:${salt.toString("base64url")}:${key.toString("base64url")}`,
);
