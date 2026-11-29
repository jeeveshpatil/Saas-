"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { publicEnv } from "@/lib/env";
import { safeRedirectPath } from "@/lib/safe-redirect";

/** Turnstile token (present when CAPTCHA is configured); Supabase Auth verifies it. */
function captchaToken(formData: FormData): string | undefined {
  const token = formData.get("captchaToken");
  return typeof token === "string" && token ? token : undefined;
}

export type AuthState = { error?: string; message?: string } | undefined;

const Credentials = z.object({
  email: z.email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72, "Password must be at most 72 characters."),
});

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = Credentials.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    ...parsed.data,
    options: { captchaToken: captchaToken(formData) },
  });
  if (error) return { error: error.message };

  redirect(safeRedirectPath(formData.get("next")));
}

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = Credentials.extend({
    fullName: z.string().trim().max(100).optional(),
  }).safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    fullName: formData.get("fullName") ?? undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      captchaToken: captchaToken(formData),
      emailRedirectTo: `${publicEnv.siteUrl()}/auth/callback?next=/dashboard`,
    },
  });
  if (error) return { error: error.message };

  // With email confirmation off, Supabase returns a session immediately.
  if (data.session) redirect("/dashboard");

  return { message: "Check your inbox to confirm your email, then log in." };
}
