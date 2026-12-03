import { describe, expect, it } from "vitest";
import { upstreamPath } from "./proxy-path";

const API = "http://api.test/api/v1";
/** The path fetch would actually request, after URL normalisation. */
const requested = (path: string) => new URL(`${API}/${path}`).pathname;

describe("upstreamPath", () => {
  it("forwards ordinary API paths", () => {
    expect(upstreamPath(["bookings", "123e4567-e89b-12d3-a456-426614174000", "accept"])).toBe(
      "bookings/123e4567-e89b-12d3-a456-426614174000/accept",
    );
    expect(upstreamPath(["auth", "me"])).toBe("auth/me");
    expect(upstreamPath(["auth", "consent"])).toBe("auth/consent");
  });

  it("blocks the webhooks and the token routes", () => {
    expect(upstreamPath(["payments", "webhooks", "paystack"])).toBeNull();
    expect(upstreamPath(["auth", "refresh"])).toBeNull();
    expect(upstreamPath(["auth", "login"])).toBeNull();
  });

  it("refuses dot and empty segments (#38)", () => {
    // Next hands over decoded segments: "..%2Fauth%2Frefresh" arrives as "../auth/refresh".
    expect(upstreamPath(["x", "..", "auth", "refresh"])).toBeNull();
    expect(upstreamPath(["x", ".", "bookings"])).toBeNull();
    expect(upstreamPath(["bookings", ""])).toBeNull();
    expect(upstreamPath([])).toBeNull();
  });

  it("keeps encoded slashes, backslashes and dots inside one segment (#38)", () => {
    for (const segment of [
      "../auth/refresh",
      "../payments/webhooks/paystack",
      "..\\auth\\refresh",
      "%2e%2e",
      "%2e%2e/auth/refresh",
    ]) {
      const path = upstreamPath(["x", segment]);
      expect(path).not.toBeNull();
      expect(requested(path!)).toMatch(/^\/api\/v1\/x\/[^/]+$/);
    }
  });

  it("cannot inject a query string or fragment", () => {
    const path = upstreamPath(["bookings", "1?role=ops#frag"])!;
    const url = new URL(`${API}/${path}`);
    expect(url.search).toBe("");
    expect(url.hash).toBe("");
  });
});
