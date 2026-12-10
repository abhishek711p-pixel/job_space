import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/env", () => ({ sessionSecret: "test-secret" }));

const { passportSharePath, readPassportShareToken } = await import("./share-link");

describe("passport share link", () => {
  it("round-trips a Passport ID", () => {
    const path = passportSharePath("HNT-BD-26-6851");
    expect(path.startsWith("/p/HNT-BD-26-6851.")).toBe(true);
    expect(readPassportShareToken(path.slice(3))).toBe("HNT-BD-26-6851");
  });

  it("refuses a guessed or edited link", () => {
    const token = passportSharePath("HNT-BD-26-6851").slice(3);
    expect(readPassportShareToken("HNT-BD-26-6852" + token.slice(14))).toBe(null);
    expect(readPassportShareToken("HNT-BD-26-6851")).toBe(null);
    expect(readPassportShareToken("HNT-BD-26-6851.short")).toBe(null);
    expect(readPassportShareToken("")).toBe(null);
  });
});
