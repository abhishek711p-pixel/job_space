import { describe, expect, it } from "vitest";
import { checkLogo, companyLogoPath, LOGO_MAX_BYTES, sniffImageType } from "@/lib/admin/logo";

const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
const svg = new TextEncoder().encode(
  '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
);

describe("sniffImageType", () => {
  it("reads the real type from the bytes", () => {
    expect(sniffImageType(png)).toBe("image/png");
    expect(sniffImageType(jpeg)).toBe("image/jpeg");
    expect(sniffImageType(webp)).toBe("image/webp");
  });

  it("rejects SVG and anything else", () => {
    expect(sniffImageType(svg)).toBeNull();
    expect(sniffImageType(new Uint8Array([1, 2, 3]))).toBeNull();
  });
});

describe("checkLogo", () => {
  it("accepts small images", () => {
    expect(checkLogo(png)).toEqual({ ok: true, mime: "image/png" });
  });

  it("explains empty, large and wrong files", () => {
    expect(checkLogo(new Uint8Array())).toEqual({ ok: false, error: "That file is empty." });
    const big = new Uint8Array(LOGO_MAX_BYTES + 1);
    big.set(png);
    expect(checkLogo(big).ok).toBe(false);
    expect(checkLogo(svg)).toEqual({ ok: false, error: "Use a PNG, JPG or WEBP image." });
  });
});

describe("companyLogoPath", () => {
  it("changes when the logo changes", () => {
    const a = companyLogoPath("c1", new Date(1000));
    const b = companyLogoPath("c1", new Date(2000));
    expect(a.startsWith("/api/companies/c1/logo?v=")).toBe(true);
    expect(a === b).toBe(false);
  });
});
