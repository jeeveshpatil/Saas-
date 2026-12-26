"use client";

import { useActionState, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button, Field } from "@/components/ui";
import type { AuthState } from "./actions";
import { Turnstile, turnstileSiteKey } from "./turnstile";

export function AuthForm({
  mode,
  action,
  next,
}: {
  mode: "login" | "signup";
  action: (prev: AuthState, formData: FormData) => Promise<AuthState>;
  next?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [captchaToken, setCaptchaToken] = useState("");
  const waitingForCaptcha = Boolean(turnstileSiteKey) && !captchaToken;

  return (
    <form action={formAction} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      {mode === "signup" && (
        <Field label="Name" name="fullName" autoComplete="name" placeholder="Ada Lovelace" />
      )}
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@company.com"
        required
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete={mode === "login" ? "current-password" : "new-password"}
        minLength={8}
        required
        hint={mode === "signup" ? "At least 8 characters." : undefined}
      />

      <Turnstile resetKey={state} onTokenChange={setCaptchaToken} />
      {waitingForCaptcha && (
        <p className="text-xs text-muted">Tick “Verify you are human” above to continue.</p>
      )}

      {state?.error && (
        <p role="alert" className="rounded-lg bg-bad/10 px-3 py-2 text-sm text-bad">
          {state.error}
        </p>
      )}
      {state?.message && (
        <p role="status" className="rounded-lg bg-good/10 px-3 py-2 text-sm text-good">
          {state.message}
        </p>
      )}

      <Button type="submit" className="w-full" disabled={pending || waitingForCaptcha}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {mode === "login" ? "Log in" : "Create account"}
      </Button>
    </form>
  );
}
