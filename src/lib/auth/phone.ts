const INDIAN_MOBILE = /^[6-9]\d{9}$/;

export function normalizeIndianMobile(input: string): string | null {
  const value = input.trim();
  if (!/^(?:\+91)?[\d -]+$/.test(value)) return null;
  let digits = value.replace(/\D/g, "");
  if (value.startsWith("+") && digits.length !== 12) return null;
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return INDIAN_MOBILE.test(digits) ? `+91${digits}` : null;
}

/** "+91 98765 43210". Accounts made with Google or LinkedIn may have no number. */
export function formatPhone(e164: string | null): string {
  if (!e164) return "No mobile number";
  const local = e164.replace(/^\+91/, "");
  return local.length === 10 ? `+91 ${local.slice(0, 5)} ${local.slice(5)}` : e164;
}

export function formatTypedMobile(input: string): string {
  const digits = input.replace(/\D/g, "").slice(0, 10);
  return digits.length > 5 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits;
}
