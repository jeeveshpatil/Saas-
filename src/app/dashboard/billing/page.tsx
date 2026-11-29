import type { Metadata } from "next";
import { AlertCircle, Check, CheckCircle2 } from "lucide-react";
import { Badge, Button, Card, CardHeader, cn } from "@/components/ui";
import { UsageMeter } from "@/components/usage-meter";
import { getSession } from "@/lib/data";
import { PLANS } from "@/lib/plans";
import { billingEnabled } from "@/lib/env-server";

export const metadata: Metadata = { title: "Billing" };

export default async function BillingPage({ searchParams }: PageProps<"/dashboard/billing">) {
  const { checkout } = await searchParams;
  const { profile, plan, usage } = await getSession();
  const isPro = plan.id === "pro";
  const payments = billingEnabled();
  const renews = profile.current_period_end
    ? new Date(profile.current_period_end).toLocaleDateString(undefined, { dateStyle: "long" })
    : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Billing</h1>
        <p className="mt-1 text-sm text-muted">Manage your plan and payment details.</p>
      </div>

      {(!payments || checkout === "disabled") && (
        <div role="status" className="flex items-start gap-2 rounded-xl bg-surface-2 px-4 py-3 text-sm text-muted">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>
            Payments aren&apos;t enabled on this deployment, so everyone is on the Free plan.
            The owner can turn on Pro upgrades by adding Stripe keys.
          </p>
        </div>
      )}
      {checkout === "success" && (
        <div role="status" className="flex items-start gap-2 rounded-xl bg-good/10 px-4 py-3 text-sm text-good">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>
            Payment received — welcome to Pro! If your plan still shows Free, refresh in a few seconds
            while Stripe confirms the subscription.
          </p>
        </div>
      )}
      {checkout === "exists" && (
        <div role="status" className="flex items-start gap-2 rounded-xl bg-surface-2 px-4 py-3 text-sm text-muted">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>You already have an active subscription. It can take a few seconds to show up here.</p>
        </div>
      )}
      {checkout === "cancelled" && (
        <div role="status" className="flex items-start gap-2 rounded-xl bg-surface-2 px-4 py-3 text-sm text-muted">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>Checkout was cancelled. You haven&apos;t been charged.</p>
        </div>
      )}

      <Card>
        <CardHeader
          title="Current plan"
          action={<Badge tone={isPro ? "accent" : "neutral"}>{plan.name}</Badge>}
        />
        <div className="grid gap-6 p-5 sm:grid-cols-2">
          <div>
            <p className="text-3xl font-semibold tracking-tight">
              ${plan.priceMonthly}
              <span className="text-base font-normal text-muted"> / month</span>
            </p>
            {isPro && profile.subscription_status && (
              <p className="mt-2 text-sm text-muted">
                Status: <span className="font-medium text-fg">{profile.subscription_status.replace("_", " ")}</span>
                {renews && <> · renews {renews}</>}
              </p>
            )}
          </div>
          <UsageMeter usage={usage} />
        </div>
        {payments && profile.stripe_customer_id && (
          <div className="flex items-center justify-between gap-4 border-t border-border px-5 py-4">
            <p className="text-sm text-muted">Update your card, download invoices or cancel.</p>
            <form action="/api/stripe/portal" method="post">
              <Button variant="secondary">Manage billing</Button>
            </form>
          </div>
        )}
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {Object.values(PLANS).map((p) => {
          const current = p.id === plan.id;
          return (
            <Card key={p.id} className={cn("flex flex-col p-6", p.id === "pro" && !isPro && "ring-2 ring-accent")}>
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">{p.name}</h2>
                {current && <Badge>Current plan</Badge>}
              </div>
              <p className="mt-3">
                <span className="text-3xl font-semibold tracking-tight">${p.priceMonthly}</span>
                <span className="text-muted"> / month</span>
              </p>
              <ul className="mt-5 flex-1 space-y-2 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                    {f}
                  </li>
                ))}
              </ul>
              {p.id === "pro" && !isPro && payments && (
                <form action="/api/stripe/checkout" method="post" className="mt-6">
                  <Button className="w-full">Upgrade to Pro</Button>
                </form>
              )}
            </Card>
          );
        })}
      </div>
      <p className="text-center text-xs text-muted">
        {payments
          ? "Payments are processed securely by Stripe. In test mode use card 4242 4242 4242 4242."
          : "Pro upgrades are unavailable until payments are enabled."}
      </p>
    </div>
  );
}
