import { describe, expect, it } from "vitest";
import { pickForwardedIp } from "@/lib/forwarded-ip";

describe("pickForwardedIp", () => {
  it("takes the address the load balancer added, not one the visitor sent", () => {
    // Visitor sent "6.6.6.6"; the load balancer appended the real 203.0.113.9.
    expect(pickForwardedIp("6.6.6.6, 203.0.113.9", 1)).toBe("203.0.113.9");
    expect(pickForwardedIp("203.0.113.9", 1)).toBe("203.0.113.9");
  });

  it("skips our own proxies when there are two (CloudFront, then the load balancer)", () => {
    expect(pickForwardedIp("6.6.6.6, 203.0.113.9, 70.132.0.1", 2)).toBe("203.0.113.9");
  });

  it("ignores the header when no proxy is trusted, or it is empty", () => {
    expect(pickForwardedIp("203.0.113.9", 0)).toBe(null);
    expect(pickForwardedIp(null, 1)).toBe(null);
    expect(pickForwardedIp(" , ", 1)).toBe(null);
  });

  it("uses the first entry when there are fewer entries than proxies", () => {
    expect(pickForwardedIp("203.0.113.9", 2)).toBe("203.0.113.9");
  });
});
