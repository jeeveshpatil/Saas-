import "server-only";
import Stripe from "stripe";
import { serverEnv } from "@/lib/env-server";

let stripe: Stripe | undefined;

/** Lazily constructed so builds don't need STRIPE_SECRET_KEY. */
export function getStripe(): Stripe {
  stripe ??= new Stripe(serverEnv.stripeSecretKey(), {
    appInfo: { name: "Pulseboard" },
  });
  return stripe;
}
