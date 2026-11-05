// Temporary: replaced by OTP login + admin role check once auth is built.
export function isAdminRequest(req: Request): boolean {
  const expected = process.env.ADMIN_API_KEY;
  const provided = req.headers.get("x-admin-key");
  return Boolean(expected) && provided === expected;
}