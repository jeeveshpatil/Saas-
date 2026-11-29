import "server-only";
import { required } from "@/lib/env";

// Secrets live here, behind `server-only`: importing this from a Client Component fails the build.
export const serverEnv = {
  supabaseSecretKey: () =>
    required("SUPABASE_SECRET_KEY", process.env.SUPABASE_SECRET_KEY),
  stripeSecretKey: () =>
    required("STRIPE_SECRET_KEY", process.env.STRIPE_SECRET_KEY),
  stripeWebhookSecret: () =>
    required("STRIPE_WEBHOOK_SECRET", process.env.STRIPE_WEBHOOK_SECRET),
  stripeProPriceId: () =>
    required("STRIPE_PRO_PRICE_ID", process.env.STRIPE_PRO_PRICE_ID),
};

/**
 * Payments are optional: without STRIPE_SECRET_KEY + STRIPE_PRO_PRICE_ID the app runs
 * free-only (no upgrade buttons; Stripe routes refuse politely).
 */
export function billingEnabled(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRO_PRICE_ID);
}
