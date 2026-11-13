import { describe, expect, it } from "vitest";
import { readProfile } from "@/lib/auth/oauth-profile";

describe("readProfile", () => {
  it("reads a verified Google or LinkedIn profile", () => {
    expect(
      readProfile({
        sub: "123",
        email: "Aarav@Gmail.com ",
        email_verified: true,
        name: " Aarav Shah ",
      }),
    ).toEqual({ sub: "123", email: "aarav@gmail.com", name: "Aarav Shah" });
  });

  it("accepts LinkedIn's string flag", () => {
    expect(readProfile({ sub: "a", email: "a@b.co", email_verified: "true" })?.email).toBe(
      "a@b.co",
    );
  });

  it("refuses an unverified or missing email", () => {
    expect(readProfile({ sub: "1", email: "a@b.co", email_verified: false })).toBe(null);
    expect(readProfile({ sub: "1", email_verified: true })).toBe(null);
    expect(readProfile({ email: "a@b.co", email_verified: true })).toBe(null);
    expect(readProfile({ sub: "1", email: "not-an-email", email_verified: true })).toBe(null);
    expect(readProfile(null)).toBe(null);
  });
});
