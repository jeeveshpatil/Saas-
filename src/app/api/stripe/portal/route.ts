import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { getStripe } from "@/lib/stripe";
import { publicEnv } from "@/lib/env";

/** Opens the Stripe Billing Portal (cancel, update card, invoices). */
export async function POST() {
  const siteUrl = publicEnv.siteUrl();
  const { supabase, user } = await getUser();
  if (!user) {
    return NextResponse.redirect(`${siteUrl}/login?next=/dashboard/billing`, 303);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("stripe_customer_id")
    .eq("id", user.id)
    .single();
  if (!profile?.stripe_customer_id) {
    return NextResponse.redirect(`${siteUrl}/dashboard/billing`, 303);
  }

  const session = await getStripe().billingPortal.sessions.create({
    customer: profile.stripe_customer_id,
    return_url: `${siteUrl}/dashboard/billing`,
  });
  return NextResponse.redirect(session.url, 303);
}
