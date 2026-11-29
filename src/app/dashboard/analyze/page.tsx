import type { Metadata } from "next";
import { getSession } from "@/lib/data";
import { aiEnabled, billingEnabled } from "@/lib/env-server";
import { AnalyzeForm } from "./analyze-form";

export const metadata: Metadata = { title: "New analysis" };

export default async function AnalyzePage() {
  const { plan, usage } = await getSession();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">New analysis</h1>
        <p className="mt-1 text-sm text-muted">
          Paste reviews, support tickets, survey answers or NPS comments. {usage.remaining} of{" "}
          {usage.limit} analyses left this month.
        </p>
      </div>
      <AnalyzeForm
        maxChars={plan.maxInputChars}
        quotaExhausted={usage.exhausted}
        planName={plan.name}
        canUpgrade={plan.id === "free" && billingEnabled()}
        usesClaude={aiEnabled()}
      />
    </div>
  );
}
