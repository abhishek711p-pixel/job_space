import { describe, expect, it } from "vitest";
import { formatPhone, formatTypedMobile, normalizeIndianMobile } from "@/lib/auth/phone";
import {
  applyJobOf,
  afterSignInPath,
  applySignInBack,
  finishProfileHref,
  withApplyOrigin,
  isApplyPath,
  safeNextPath,
  signInHref,
} from "@/lib/auth/next-path";
import {
  createSessionToken,
  generateOtp,
  hashOtp,
  otpMatches,
  readSessionToken,
} from "@/lib/auth/token";

const SECRET = "a".repeat(64);

describe("normalizeIndianMobile", () => {
  it("accepts common ways of typing a number", () => {
    expect(normalizeIndianMobile("98765 43210")).toBe("+919876543210");
    expect(normalizeIndianMobile("+91 98765-43210")).toBe("+919876543210");
    expect(normalizeIndianMobile("09876543210")).toBe("+919876543210");
  });

  it("rejects numbers that are not Indian mobiles", () => {
    expect(normalizeIndianMobile("12345 67890")).toBeNull();
    expect(normalizeIndianMobile("98765")).toBeNull();
    expect(normalizeIndianMobile("")).toBeNull();
  });

  it("rejects letters and misplaced punctuation instead of silently removing them", () => {
    expect(normalizeIndianMobile("u9876543210")).toBeNull();
    expect(normalizeIndianMobile("98765+43210")).toBeNull();
    expect(normalizeIndianMobile("+9876543210")).toBeNull();
    expect(normalizeIndianMobile("+91 98765 4321")).toBeNull();
  });

  it("formats for display and while typing", () => {
    expect(formatPhone("+919876543210")).toBe("+91 98765 43210");
    expect(formatTypedMobile("9876543210123")).toBe("98765 43210");
    expect(formatTypedMobile("987")).toBe("987");
  });
});

describe("safeNextPath", () => {
  it("keeps paths inside the app", () => {
    expect(safeNextPath("/jobs/abc/apply")).toBe("/jobs/abc/apply");
    expect(safeNextPath(["/profile", "/x"])).toBe("/profile");
  });

  it("blocks links that leave the site or loop", () => {
    expect(safeNextPath("https://evil.example")).toBe("/");
    expect(safeNextPath("//evil.example")).toBe("/");
    expect(safeNextPath("/\\evil.example")).toBe("/");
    expect(safeNextPath("/signin?next=/x")).toBe("/");
    expect(safeNextPath(undefined, "/profile")).toBe("/profile");
  });

  it("knows the apply journey and builds sign in links", () => {
    expect(isApplyPath("/jobs/abc/apply")).toBe(true);
    expect(isApplyPath("/jobs/abc")).toBe(false);
    expect(signInHref("/")).toBe("/signin");
    expect(signInHref("/passport")).toBe("/signin?next=%2Fpassport");
  });
});

describe("session token", () => {
  it("round trips and carries the version", () => {
    const token = createSessionToken("user_1", 3, SECRET, 1000);
    expect(readSessionToken(token, SECRET, 1001)).toEqual({
      sub: "user_1",
      v: 3,
      iat: 1000,
      exp: 1000 + 30 * 24 * 60 * 60,
    });
  });

  it("rejects tampered, foreign and expired tokens", () => {
    const token = createSessionToken("user_1", 0, SECRET, 1000, 60);
    const [body, sig] = token.split(".");
    const forged = Buffer.from(
      JSON.stringify({ sub: "admin", v: 0, iat: 1000, exp: 9e9 }),
    ).toString("base64url");
    expect(readSessionToken(`${forged}.${sig}`, SECRET, 1001)).toBeNull();
    expect(readSessionToken(`${body}.${sig}`, "b".repeat(64), 1001)).toBeNull();
    expect(readSessionToken(token, SECRET, 1061)).toBeNull();
    expect(readSessionToken("garbage", SECRET, 1001)).toBeNull();
    expect(readSessionToken(undefined, SECRET, 1001)).toBeNull();
  });
});

describe("one-time codes", () => {
  it("are six digits", () => {
    for (let i = 0; i < 50; i++) expect(/^\d{6}$/.test(generateOtp())).toBe(true);
  });

  it("only match the same phone and code", () => {
    const hash = hashOtp("+919876543210", "123456", SECRET);
    expect(otpMatches("+919876543210", "123456", hash, SECRET)).toBe(true);
    expect(otpMatches("+919876543210", "123457", hash, SECRET)).toBe(false);
    expect(otpMatches("+919999999999", "123456", hash, SECRET)).toBe(false);
  });
});

describe("after sign-in with an unfinished profile", () => {
  const job = "cmw3kkmpr00018a3jrykk7zfn";

  it("keeps the apply flow for any apply step", () => {
    expect(finishProfileHref(`/jobs/${job}/apply`)).toBe(`/jobs/${job}/apply`);
    expect(finishProfileHref(`/jobs/${job}/apply/ready`)).toBe(`/jobs/${job}/apply/ready`);
    expect(finishProfileHref(`/jobs/${job}/apply?step=apply`)).toBe(
      `/jobs/${job}/apply?step=apply`,
    );
  });

  it("sends a round booked for a job into that job's apply flow", () => {
    expect(finishProfileHref(`/qualify/book?job=${job}`)).toBe(`/jobs/${job}/apply`);
    expect(finishProfileHref(`/qualify/QR-AB12-CD34?job=${job}`)).toBe(`/jobs/${job}/apply`);
  });

  it("uses the career page only when no job is involved", () => {
    expect(finishProfileHref("/")).toBe("/profile/career");
    expect(finishProfileHref("/qualify/book")).toBe("/profile/career?next=%2Fqualify%2Fbook");
    expect(finishProfileHref("/applications")).toBe("/profile/career?next=%2Fapplications");
    expect(finishProfileHref("/qualify/book?job=../../x")).toBe(
      "/profile/career?next=%2Fqualify%2Fbook%3Fjob%3D..%2F..%2Fx",
    );
  });

  it("reads the job only from real apply or qualify paths", () => {
    expect(applyJobOf(`/jobs/${job}/apply/profile`)).toBe(job);
    expect(applyJobOf(`/qualify/book?job=${job}#x`)).toBe(job);
    expect(applyJobOf(`/jobs/${job}`)).toBeNull();
    expect(applyJobOf(`/jobs?job=${job}`)).toBeNull();
  });
});

describe("afterSignInPath", () => {
  it("sends a sign-in from home to the jobs list", () => {
    expect(afterSignInPath(undefined)).toBe("/jobs");
    expect(afterSignInPath("/")).toBe("/jobs");
    expect(afterSignInPath("/?q=react")).toBe("/jobs");
  });

  it("returns to the job or apply step sign-in started from", () => {
    expect(afterSignInPath("/jobs/cmwuqh4xn0005gs7dz3z0g2so")).toBe(
      "/jobs/cmwuqh4xn0005gs7dz3z0g2so",
    );
    expect(afterSignInPath("/jobs/cmwuqh4xn0005gs7dz3z0g2so/apply")).toBe(
      "/jobs/cmwuqh4xn0005gs7dz3z0g2so/apply",
    );
    expect(afterSignInPath("/saved")).toBe("/saved");
  });

  it("never leaves the site", () => {
    expect(afterSignInPath("//evil.example")).toBe("/jobs");
    expect(afterSignInPath("https://evil.example")).toBe("/jobs");
  });
});

describe("apply sign-in goes back to the Apply button's page", () => {
  const job = "cmabc1234567890abcdefghij";
  it("adds the page the button sits on", () => {
    expect(withApplyOrigin(`/jobs/${job}/apply`, `/jobs/${job}`)).toBe(
      `/jobs/${job}/apply?from=${encodeURIComponent(`/jobs/${job}`)}`,
    );
    expect(withApplyOrigin(`/jobs/${job}/apply`, "/jobs?level=2")).toBe(
      `/jobs/${job}/apply?from=${encodeURIComponent("/jobs?level=2")}`,
    );
    expect(withApplyOrigin("/applications", `/jobs/${job}`)).toBe("/applications");
    expect(withApplyOrigin(`/jobs/${job}/apply`, `/jobs/${job}/apply/ready`)).toBe(
      `/jobs/${job}/apply`,
    );
  });
  it("returns to that page, never into the apply steps", () => {
    expect(applySignInBack(job, `/jobs/${job}`)).toBe(`/jobs/${job}`);
    expect(applySignInBack(job, "/jobs?level=2")).toBe("/jobs?level=2");
    expect(applySignInBack(job, undefined)).toBe(`/jobs/${job}`);
    expect(applySignInBack(job, "//evil.com")).toBe(`/jobs/${job}`);
    expect(applySignInBack(job, `/jobs/${job}/apply/ready`)).toBe(`/jobs/${job}`);
    expect(applySignInBack(job, "/")).toBe("/");
  });
});
