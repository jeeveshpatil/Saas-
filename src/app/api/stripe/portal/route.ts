import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { getStripe } from "@/lib/stripe";
import { publicEnv } from "@/lib/env";
import { isSameOrigin } from "@/lib/same-origin";
import { billingEnabled } from "@/lib/env-server";

/** Opens the Stripe Billing Portal (cancel, update card, invoices). */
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
    .select("stripe_customer_id")
    .eq("id", user.id)
    .single();
  if (!profile?.stripe_customer_id) {
    return NextResponse.redirect(new URL("/dashboard/billing", siteUrl), 303);
  }

  const session = await getStripe().billingPortal.sessions.create({
    customer: profile.stripe_customer_id,
    return_url: `${siteUrl}/dashboard/billing`,
  });
  return NextResponse.redirect(session.url, 303);
}
