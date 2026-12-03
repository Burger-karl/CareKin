/**
 * Which API paths the browser may reach through /api/proxy, and how to build them safely.
 *
 * The webhooks are for Paystack only, and the auth routes go through /api/auth, which keeps the
 * tokens in httpOnly cookies. Everything else is forwarded with the user's bearer token.
 */
const BLOCKED = [/^payments\/webhooks\//, /^auth\/(?!me$|consent$)/];

/**
 * The API path for the proxy's catch-all segments, or null if it must not be forwarded.
 *
 * A segment can carry encoded characters, such as "..%2Fauth%2Frefresh". Joined as-is, the
 * dot segments and slashes would change the path after the blocklist check, when fetch normalises
 * the URL (issue #38). So dot and empty segments are refused, and each segment is encoded again,
 * so that "/", "\", "?" and "#" inside it stay part of that one segment.
 */
export function upstreamPath(segments: string[]): string | null {
  if (segments.length === 0) return null;
  if (segments.some((s) => s === "" || s === "." || s === "..")) return null;
  const path = segments.join("/");
  if (BLOCKED.some((re) => re.test(path))) return null;
  return segments.map(encodeURIComponent).join("/");
}
