import { publicEnv } from "@/lib/env";

/**
 * CSRF defence in depth for cookie-authenticated POST route handlers.
 * (Supabase cookies are SameSite=Lax, and Server Actions already check Origin.)
 * Browsers always send Origin on cross-site POSTs, so a mismatch means another site.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") !== "cross-site";
  return origin === new URL(publicEnv.siteUrl()).origin;
}
