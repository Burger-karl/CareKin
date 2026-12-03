import { describe, expect, it } from "vitest";
import { CLIENT_IP_HEADER, PROXY_SECRET_HEADER, clientIpHeaders, visitorIp } from "./client-ip";

const h = (init: Record<string, string>) => new Headers(init);

describe("visitorIp", () => {
  it("takes the last X-Forwarded-For entry, the one our host appended", () => {
    // The visitor sent "6.6.6.6" to dodge limits; the host appended the real address.
    expect(visitorIp(h({ "x-forwarded-for": "6.6.6.6, 102.89.1.7" }))).toBe("102.89.1.7");
    expect(visitorIp(h({ "x-forwarded-for": "102.89.1.7" }))).toBe("102.89.1.7");
  });
  it("uses the host's own header when one is configured", () => {
    const headers = h({ "x-forwarded-for": "6.6.6.6, 10.0.0.1", "cf-connecting-ip": "2c0f:f5c0::1" });
    expect(visitorIp(headers, "CF-Connecting-IP")).toBe("2c0f:f5c0::1");
  });
  it("returns null for missing or malformed values", () => {
    expect(visitorIp(h({}))).toBeNull();
    expect(visitorIp(h({ "x-forwarded-for": "1.2.3.4, not-an-ip" }))).toBeNull();
    expect(visitorIp(h({ "x-forwarded-for": "1.2.3.4" }), "true-client-ip")).toBeNull();
  });
});

describe("clientIpHeaders", () => {
  const secret = "s".repeat(40);
  it("sends the IP with the shared secret", () => {
    expect(clientIpHeaders(h({ "x-forwarded-for": "102.89.1.7" }), { secret })).toEqual({
      [CLIENT_IP_HEADER]: "102.89.1.7",
      [PROXY_SECRET_HEADER]: secret,
    });
  });
  it("sends nothing without a secret or an IP", () => {
    expect(clientIpHeaders(h({ "x-forwarded-for": "102.89.1.7" }), {})).toEqual({});
    expect(clientIpHeaders(h({}), { secret })).toEqual({});
  });
});
