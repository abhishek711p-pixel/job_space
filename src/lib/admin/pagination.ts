import { COUNT_CAP } from "@/lib/pagination";

export const ADMIN_COUNT_CAP = COUNT_CAP;
export const ADMIN_PAGE_SIZE = 20;

export type AdminCursor = {
  s: string | number;
  id: string;
};

export function encodeAdminCursor(s: string | number, id: string): string {
  return Buffer.from(JSON.stringify({ s, id }), "utf8").toString("base64url");
}

export function decodeAdminCursor(raw: unknown): AdminCursor | null {
  if (typeof raw !== "string" || !raw || raw.length > 300) return null;
  try {
    const parsed: unknown = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    if (typeof parsed !== "object" || parsed === null) return null;
    const { s, id } = parsed as { s?: unknown; id?: unknown };
    if (typeof id !== "string" || !id || id.length > 80) return null;
    if (typeof s !== "string" && typeof s !== "number") return null;
    if (typeof s === "number" && !Number.isFinite(s)) return null;
    return { s, id };
  } catch {
    return null;
  }
}

export function formatCappedCount(
  total: number,
  capped: boolean,
  singular: string,
  plural: string,
): string {
  const formatted = total.toLocaleString("en-IN");
  if (capped) return `${formatted}+ ${plural}`;
  return `${formatted} ${total === 1 ? singular : plural}`;
}
