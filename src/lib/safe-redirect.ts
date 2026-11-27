// No imports: unit-tested directly by tests/security.test.ts.

const BASE = "http://internal.invalid";

/**
 * Returns a same-origin path (pathname + search + hash) or the fallback.
 * Parsing with the WHATWG URL parser defeats tricks a prefix check misses,
 * e.g. "/\evil.com", "/\t/evil.com" or "//evil.com", which browsers treat as
 * protocol-relative URLs to another host.
 */
export function safeRedirectPath(value: unknown, fallback = "/dashboard"): string {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  try {
    const url = new URL(value, BASE);
    if (url.origin !== BASE) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
