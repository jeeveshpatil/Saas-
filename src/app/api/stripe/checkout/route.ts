import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";
import { publicEnv } from "@/lib/env";
import { billingEnabled, serverEnv } from "@/lib/env-server";
import { isSameOrigin } from "@/lib/same-origin";
import { planFromSubscriptionStatus } from "@/lib/plans";

/** Creates a Stripe Checkout session for the Pro plan and redirects to it. */
export async function POST(request: Request) {
  const siteUrl = publicEnv.siteUrl();
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!billingEnabled()) {
    return NextResponse.redirect(new URL("/dashboard/billing?checkout=disabled", siteUrl), 303);
  }

  const { supabase, user } = await getUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login?next=/dashboard/billing", siteUrl), 303);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, plan, stripe_customer_id")
    .eq("id", user.id)
    .single();
  if (!profile) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }
  if (profile.plan === "pro") {
    return NextResponse.redirect(new URL("/dashboard/billing", siteUrl), 303);
  }

  const stripe = getStripe();
  const admin = createAdminClient();

  // One Stripe customer per user. The idempotency key and conditional update stop
  // two concurrent checkouts from creating (and storing) two different customers.
  let customerId = profile.stripe_customer_id;
  if (!customerId) {
    const customer = await stripe.customers.create(
      { email: profile.email, metadata: { user_id: user.id } },
      { idempotencyKey: `create-customer-${user.id}` },
    );
    await admin
      .from("profiles")
      .update({ stripe_customer_id: customer.id })
      .eq("id", user.id)
      .is("stripe_customer_id", null);
    const { data: fresh } = await admin
      .from("profiles")
      .select("stripe_customer_id")
      .eq("id", user.id)
      .single();
    customerId = fresh?.stripe_customer_id ?? customer.id;
  }

  // Don't let a user pay twice (e.g. two tabs, or the webhook hasn't landed yet).
  const existing = await stripe.subscriptions.list({ customer: customerId, status: "all", limit: 10 });
  if (existing.data.some((s) => planFromSubscriptionStatus(s.status) === "pro")) {
    return NextResponse.redirect(new URL("/dashboard/billing?checkout=exists", siteUrl), 303);
  }

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    client_reference_id: user.id,
    line_items: [{ price: serverEnv.stripeProPriceId(), quantity: 1 }],
    subscription_data: { metadata: { user_id: user.id } },
    allow_promotion_codes: true,
    success_url: `${siteUrl}/dashboard/billing?checkout=success`,
    cancel_url: `${siteUrl}/dashboard/billing?checkout=cancelled`,
  });

  if (!session.url) {
    return NextResponse.json({ error: "Could not start checkout." }, { status: 500 });
  }
  return NextResponse.redirect(session.url, 303);
}
