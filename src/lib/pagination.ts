export const MAX_PAGE = 100;
export const COUNT_CAP = 10_000;

export type FeedCursor = { publishedAt: Date; id: string };

export function encodeCursor(cursor: FeedCursor): string {
  const payload = JSON.stringify({ p: cursor.publishedAt.toISOString(), i: cursor.id });
  return Buffer.from(payload, "utf8").toString("base64url");
}

export function decodeCursor(raw: string): FeedCursor | null {
  try {
    const value: unknown = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    if (typeof value !== "object" || value === null) return null;
    const { p, i } = value as { p?: unknown; i?: unknown };
    if (typeof p !== "string" || typeof i !== "string" || i.length === 0) return null;
    const publishedAt = new Date(p);
    if (Number.isNaN(publishedAt.getTime())) return null;
    return { publishedAt, id: i };
  } catch {
    return null;
  }
}
