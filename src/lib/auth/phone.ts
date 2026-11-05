/** Indian mobile numbers only for now: 10 digits starting 6 to 9. */

const INDIAN_MOBILE = /^[6-9]\d{9}$/;

/** Accepts "98765 43210", "+91 98765-43210", "09876543210". Returns "+919876543210" or null. */
export function normalizeIndianMobile(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return INDIAN_MOBILE.test(digits) ? `+91${digits}` : null;
}

/** "+919876543210" -> "+91 98765 43210". */
export function formatPhone(e164: string): string {
  const local = e164.replace(/^\+91/, "");
  return local.length === 10 ? `+91 ${local.slice(0, 5)} ${local.slice(5)}` : e164;
}

/** Groups typed digits as "98765 43210" while the user types. */
export function formatTypedMobile(input: string): string {
  const digits = input.replace(/\D/g, "").slice(0, 10);
  return digits.length > 5 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits;
}
