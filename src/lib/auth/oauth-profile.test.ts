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
    ).toEqual({ sub: "123", email: "aarav@gmail.com", name: "Aarav Shah", picture: null });
  });

  it("keeps an https picture and drops anything else", () => {
    const base = { sub: "1", email: "a@b.co", email_verified: true };
    expect(readProfile({ ...base, picture: "https://lh3.example.com/a.jpg" })?.picture).toBe(
      "https://lh3.example.com/a.jpg",
    );
    expect(readProfile({ ...base, picture: "javascript:alert(1)" })?.picture).toBe(null);
    expect(readProfile({ ...base, picture: "http://x.com/a.jpg" })?.picture).toBe(null);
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
