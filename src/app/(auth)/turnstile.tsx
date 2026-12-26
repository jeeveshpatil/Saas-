"use client";

import { useEffect, useRef } from "react";

// Cloudflare Turnstile CAPTCHA. Rendered only when NEXT_PUBLIC_TURNSTILE_SITE_KEY is set.
// The token goes into a hidden "captchaToken" field, which the Server Action forwards to
// Supabase Auth (required once CAPTCHA protection is enabled in the Supabase dashboard).

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let scriptPromise: Promise<void> | undefined;

function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = undefined;
      reject(new Error("Failed to load Turnstile"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/**
 * @param resetKey change this value to get a fresh token (tokens are single-use,
 *                 so the widget must reset after every submission attempt).
 * @param onTokenChange called with the token when the check passes, and with "" when it
 *                      expires, errors or resets, so the form can block submitting without one.
 */
export function Turnstile({
  resetKey,
  onTokenChange,
}: {
  resetKey: unknown;
  onTokenChange?: (token: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const onTokenChangeRef = useRef(onTokenChange);
  useEffect(() => {
    onTokenChangeRef.current = onTokenChange;
  }, [onTokenChange]);

  useEffect(() => {
    if (!turnstileSiteKey) return;
    let cancelled = false;
    const setToken = (token: string) => {
      if (input.current) input.current.value = token;
      onTokenChangeRef.current?.(token);
    };
    loadScript()
      .then(() => {
        if (cancelled || !container.current || !window.turnstile) return;
        widgetId.current = window.turnstile.render(container.current, {
          sitekey: turnstileSiteKey,
          callback: (token: string) => setToken(token),
          "expired-callback": () => setToken(""),
          "error-callback": () => setToken(""),
        });
      })
      .catch(() => {
        // Leave the token empty; Supabase will reject the attempt with a clear error.
      });
    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = undefined;
    };
  }, []);

  useEffect(() => {
    if (widgetId.current && window.turnstile) {
      window.turnstile.reset(widgetId.current);
      if (input.current) input.current.value = "";
      onTokenChangeRef.current?.("");
    }
  }, [resetKey]);

  if (!turnstileSiteKey) return null;
  return (
    <div>
      <div ref={container} className="min-h-[65px]" />
      <input ref={input} type="hidden" name="captchaToken" />
    </div>
  );
}
