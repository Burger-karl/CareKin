import { isIP } from "node:net";

/**
 * The visitor's IP, passed to the API so its per-IP limits (code requests, anonymous crisis presses)
 * count each visitor separately. Without it the API sees this server's address for every visitor,
 * and one busy hour locks everyone out of signing in.
 *
 * The API trusts the IP only when it comes with PROXY_SHARED_SECRET, set to the same value on both
 * sides. The browser's own X-Forwarded-For is never passed on: anyone can set it.
 */
export const CLIENT_IP_HEADER = "x-carekin-client-ip";
export const PROXY_SECRET_HEADER = "x-carekin-proxy-secret";

/**
 * Read the visitor's IP from what our host's load balancer added.
 *
 * `source` (env CLIENT_IP_SOURCE) names a header the host sets itself and overwrites, such as
 * "cf-connecting-ip" or "true-client-ip". Without it, the last X-Forwarded-For entry is used: the one
 * the host's proxy appended. Earlier entries come from the visitor and can be faked.
 */
export function visitorIp(headers: Headers, source?: string): string | null {
  const name = source?.trim().toLowerCase();
  const raw =
    name && name !== "x-forwarded-for"
      ? headers.get(name)
      : headers.get("x-forwarded-for")?.split(",").at(-1);
  const ip = raw?.trim();
  return ip && isIP(ip) ? ip : null;
}

/** Headers that tell the API who the visitor is. Empty when no secret is set or no IP is known. */
export function clientIpHeaders(
  headers: Headers,
  env: { secret?: string; source?: string } = {
    secret: process.env.PROXY_SHARED_SECRET,
    source: process.env.CLIENT_IP_SOURCE,
  },
): Record<string, string> {
  const ip = visitorIp(headers, env.source);
  if (!env.secret || !ip) return {};
  return { [CLIENT_IP_HEADER]: ip, [PROXY_SECRET_HEADER]: env.secret };
}
