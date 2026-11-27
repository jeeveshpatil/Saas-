import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { computeUsage, PLANS, startOfUsagePeriod } from "@/lib/plans";
import type { Profile } from "@/lib/database.types";
import { summarize, type AnalysisSummary } from "@/lib/aggregate";

/** Signed-in user + profile + this month's usage. Redirects to /login if signed out. */
export const getSession = cache(async () => {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { count }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    // Usage comes from the append-only ledger, not from analyses (which users can delete).
    supabase
      .from("usage_events")
      .select("id", { count: "exact", head: true })
      .gte("created_at", startOfUsagePeriod().toISOString()),
  ]);

  const safeProfile: Profile = profile ?? {
    id: user.id,
    email: user.email ?? "",
    full_name: null,
    plan: "free",
    stripe_customer_id: null,
    stripe_subscription_id: null,
    subscription_status: null,
    current_period_end: null,
    created_at: user.created_at,
    updated_at: user.created_at,
  };

  return {
    supabase,
    user,
    profile: safeProfile,
    plan: PLANS[safeProfile.plan],
    usage: computeUsage(safeProfile.plan, count ?? 0),
  };
});

export async function getDashboardData() {
  const session = await getSession();
  const { data } = await session.supabase
    .from("analyses")
    .select("id, title, item_count, sentiment_score, created_at, result")
    .order("created_at", { ascending: false })
    .limit(100);

  return { ...session, ...summarize((data ?? []) as AnalysisSummary[]) };
}
