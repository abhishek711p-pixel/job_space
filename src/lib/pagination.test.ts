import { describe, expect, it } from "vitest";
import { decodeCursor, encodeCursor } from "@/lib/pagination";

describe("feed cursor", () => {
  it("round trips", () => {
    const cursor = { publishedAt: new Date("2026-11-05T10:30:00.000Z"), id: "cjob123" };
    expect(decodeCursor(encodeCursor(cursor))).toEqual(cursor);
  });

  it("is URL safe", () => {
    const encoded = encodeCursor({ publishedAt: new Date(), id: "a/b+c" });
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it.each([
    "",
    "not-base64!",
    Buffer.from("{}").toString("base64url"),
    Buffer.from('{"p":"nope","i":"x"}').toString("base64url"),
  ])("rejects a bad cursor %#", (raw: string) => {
    expect(decodeCursor(raw)).toBeNull();
  });
});
