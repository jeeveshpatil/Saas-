import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";
import { publicEnv, serverEnv } from "@/lib/env";

/** Creates a Stripe Checkout session for the Pro plan and redirects to it. */
export async function POST() {
  const siteUrl = publicEnv.siteUrl();
  const { supabase, user } = await getUser();
  if (!user) {
    return NextResponse.redirect(`${siteUrl}/login?next=/dashboard/billing`, 303);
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
    return NextResponse.redirect(`${siteUrl}/dashboard/billing`, 303);
  }

  const stripe = getStripe();

  // Reuse one Stripe customer per user so the billing portal shows full history.
  let customerId = profile.stripe_customer_id;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: profile.email,
      metadata: { user_id: user.id },
    });
    customerId = customer.id;
    await createAdminClient()
      .from("profiles")
      .update({ stripe_customer_id: customerId })
      .eq("id", user.id);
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
