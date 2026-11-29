import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { billingEnabled, serverEnv } from "@/lib/env-server";
import { planFromSubscriptionStatus } from "@/lib/plans";

/**
 * Stripe → Supabase sync. Stripe is the source of truth for billing.
 *
 * Security properties:
 * - Every event's signature is verified against the raw body.
 * - We never trust the event payload's snapshot: the subscription is re-fetched from
 *   the Stripe API, so retries, duplicates and out-of-order delivery all converge on
 *   the current state (idempotent).
 * - Users are resolved by the customer ID we stored ourselves; a subscription can
 *   never be attached to a profile that already belongs to a different customer.
 */
export async function POST(request: Request) {
  if (!billingEnabled()) {
    return NextResponse.json({ error: "Billing is not configured" }, { status: 503 });
  }
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const stripe = getStripe();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      await request.text(),
      signature,
      serverEnv.stripeWebhookSecret(),
    );
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        if (session.mode === "subscription" && typeof session.subscription === "string") {
          await syncSubscription(stripe, session.subscription, session.client_reference_id);
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        await syncSubscription(stripe, event.data.object.id);
        break;
      default:
        break;
    }
  } catch (error) {
    console.error(`Failed to handle Stripe event ${event.id} (${event.type})`, error);
    // 500 makes Stripe retry with backoff.
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

async function syncSubscription(stripe: Stripe, subscriptionId: string, userIdHint?: string | null) {
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const customerId =
    typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;

  const admin = createAdminClient();
  const columns = "id, stripe_customer_id, stripe_subscription_id";

  // 1. Authoritative mapping: the customer we created for this user at checkout.
  let { data: profile } = await admin
    .from("profiles")
    .select(columns)
    .eq("stripe_customer_id", customerId)
    .maybeSingle();

  // 2. Fallback (e.g. the customer-id write lost a race): IDs we set ourselves on the session/subscription.
  if (!profile) {
    const candidate = userIdHint || subscription.metadata?.user_id;
    if (candidate) {
      const { data } = await admin.from("profiles").select(columns).eq("id", candidate).maybeSingle();
      if (data?.stripe_customer_id && data.stripe_customer_id !== customerId) {
        throw new Error(
          `Refusing to attach customer ${customerId} to profile ${data.id}, which belongs to another customer`,
        );
      }
      profile = data;
    }
  }
  if (!profile) throw new Error(`No user found for Stripe customer ${customerId}`);

  const isLive = planFromSubscriptionStatus(subscription.status) === "pro";
  const isCurrent =
    !profile.stripe_subscription_id || profile.stripe_subscription_id === subscription.id;
  // An update for an old, ended subscription must not downgrade the user's current one.
  if (!isCurrent && !isLive) return;

  const periodEnd = subscription.items.data[0]?.current_period_end;
  const { error } = await admin
    .from("profiles")
    .update({
      plan: isLive ? "pro" : "free",
      stripe_customer_id: customerId,
      stripe_subscription_id: subscription.id,
      subscription_status: subscription.status,
      current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
    })
    .eq("id", profile.id);
  if (error) throw error;
}
