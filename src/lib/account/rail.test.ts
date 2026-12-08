import { describe, expect, it } from "vitest";
import { railSection, showRail } from "@/lib/account/rail";

describe("showRail", () => {
  it("shows on every page once signed in", () => {
    expect(showRail("/", true)).toBe(true);
    expect(showRail("/jobs", true)).toBe(true);
    expect(showRail("/jobs/abc/apply", true)).toBe(true);
    expect(showRail("/recruiters", true)).toBe(true);
  });

  it("never on the admin panel or sign in", () => {
    expect(showRail("/admin", true)).toBe(false);
    expect(showRail("/admin/jobs", true)).toBe(false);
    expect(showRail("/signin", true)).toBe(false);
  });

  it("only on My space pages for guests", () => {
    expect(showRail("/", false)).toBe(false);
    expect(showRail("/jobs", false)).toBe(false);
    expect(showRail("/saved", false)).toBe(true);
    expect(showRail("/passport/sample", false)).toBe(false);
    expect(showRail("/profiles", false)).toBe(false);
  });
});

describe("railSection", () => {
  it("maps pages to items", () => {
    expect(railSection("/profile")).toBe("overview");
    expect(railSection("/profile/coding")).toBe("overview");
    expect(railSection("/profile/edit")).toBe("profile");
    expect(railSection("/for-you")).toBe("jobs");
    expect(railSection("/applications")).toBe("applications");
    expect(railSection("/saved")).toBe("saved");
    expect(railSection("/qualify/book")).toBe("qualification");
    expect(railSection("/qualification")).toBe("qualification");
    expect(railSection("/passport")).toBe("passport");
    expect(railSection("/passport/sample")).toBe(null);
    expect(railSection("/jobs")).toBe("jobs");
    expect(railSection("/jobs/abc")).toBe("jobs");
  });
});
