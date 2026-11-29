export const CAPTCHA_MISSING_MESSAGE =
  "Tick “Verify you are human” and wait for the green check, then try again.";

/**
 * Reads the Turnstile token the auth form posts as "captchaToken".
 * When CAPTCHA is enabled and the token is missing (box not ticked, check still running,
 * or the widget was reset after a failed attempt), return a clear error instead of letting
 * Supabase reject the request with "no captcha_token found".
 */
export function readCaptchaToken(
  formData: FormData,
  captchaEnabled: boolean,
): { token?: string; error?: string } {
  const raw = formData.get("captchaToken");
  const token = typeof raw === "string" && raw ? raw : undefined;
  if (captchaEnabled && !token) return { error: CAPTCHA_MISSING_MESSAGE };
  return { token };
}
