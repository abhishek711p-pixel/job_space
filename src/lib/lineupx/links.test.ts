import { describe, expect, it } from "vitest";
import { readCodingLink, readStoredLinks } from "@/lib/lineupx/links";

describe("readCodingLink", () => {
  it("takes the username out of every accepted link", () => {
    expect(readCodingLink("leetcode", "https://leetcode.com/u/neal_wu/")).toEqual({
      ok: true,
      username: "neal_wu",
    });
    expect(readCodingLink("leetcode", "leetcode.com/neal_wu")).toEqual({
      ok: true,
      username: "neal_wu",
    });
    expect(readCodingLink("codeforces", "https://codeforces.com/profile/tourist")).toEqual({
      ok: true,
      username: "tourist",
    });
    expect(
      readCodingLink("codechef", "https://www.codechef.com/users/gennady.korotkevich"),
    ).toEqual({ ok: true, username: "gennady.korotkevich" });
    expect(readCodingLink("hackerrank", "https://www.hackerrank.com/profile/asha_v")).toEqual({
      ok: true,
      username: "asha_v",
    });
    expect(readCodingLink("hackerrank", "https://www.hackerrank.com/asha_v")).toEqual({
      ok: true,
      username: "asha_v",
    });
    expect(readCodingLink("hackerearth", "https://www.hackerearth.com/@asha/")).toEqual({
      ok: true,
      username: "asha",
    });
    expect(readCodingLink("hackerearth", "@asha")).toEqual({ ok: true, username: "asha" });
  });

  it("takes a bare username and an empty value", () => {
    expect(readCodingLink("codeforces", " -is-this-fft- ")).toEqual({
      ok: true,
      username: "-is-this-fft-",
    });
    expect(readCodingLink("leetcode", "  ")).toEqual({ ok: true, username: "" });
  });

  it("refuses other sites and bad usernames", () => {
    expect(readCodingLink("leetcode", "https://codeforces.com/profile/tourist").ok).toBe(false);
    expect(readCodingLink("leetcode", ".dotfirst").ok).toBe(false);
    expect(readCodingLink("leetcode", "has space").ok).toBe(false);
    expect(readCodingLink("leetcode", "x".repeat(41)).ok).toBe(false);
  });
});

describe("readStoredLinks", () => {
  it("keeps only known sites with text", () => {
    expect(readStoredLinks({ leetcode: "a", codeforces: "", github: "x", codechef: 3 })).toEqual({
      leetcode: "a",
      codeforces: "",
    });
    expect(readStoredLinks(null)).toEqual({});
  });
});
