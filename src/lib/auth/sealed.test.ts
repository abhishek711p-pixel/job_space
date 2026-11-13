import { describe, expect, it } from "vitest";
import { seal, unseal } from "@/lib/auth/sealed";

describe("sealed values", () => {
  it("reads back what it sealed", () => {
    const token = seal({ a: 1 }, "secret", 60, 1000);
    expect(unseal(token, "secret", 1010)).toEqual({ a: 1 });
  });

  it("refuses a wrong secret, a changed body and an expired value", () => {
    const token = seal({ a: 1 }, "secret", 60, 1000);
    expect(unseal(token, "other", 1010)).toBe(null);
    const [, sig] = token.split(".");
    const forged = `${Buffer.from(JSON.stringify({ d: { a: 2 }, exp: 2000 })).toString("base64url")}.${sig}`;
    expect(unseal(forged, "secret", 1010)).toBe(null);
    expect(unseal(token, "secret", 1061)).toBe(null);
    expect(unseal(undefined, "secret")).toBe(null);
  });
});
