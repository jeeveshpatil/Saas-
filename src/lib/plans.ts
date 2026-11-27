// Pure plan / quota logic — no I/O, so it is unit-tested in plans.test.ts.

export type PlanId = "free" | "pro";

export interface PlanConfig {
  id: PlanId;
  name: string;
  priceMonthly: number;
  analysesPerMonth: number;
  maxInputChars: number;
  features: string[];
}

export const PLANS: Record<PlanId, PlanConfig> = {
  free: {
    id: "free",
    name: "Free",
    priceMonthly: 0,
    analysesPerMonth: 5,
    maxInputChars: 8_000,
    features: [
      "5 AI analyses / month",
      "Up to 8,000 characters per analysis",
      "Sentiment, themes & action items",
      "Dashboard history",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceMonthly: 19,
    analysesPerMonth: 200,
    maxInputChars: 60_000,
    features: [
      "200 AI analyses / month",
      "Up to 60,000 characters per analysis",
      "Trend charts across all analyses",
      "Priority support",
    ],
  },
};

/** Stripe subscription statuses that should unlock paid features. */
const ACTIVE_STATUSES = new Set(["active", "trialing", "past_due"]);

export function planFromSubscriptionStatus(status: string | null | undefined): PlanId {
  return status && ACTIVE_STATUSES.has(status) ? "pro" : "free";
}

/** First instant of the current calendar month in UTC. Usage resets here. */
export function startOfUsagePeriod(now: Date = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export interface Usage {
  used: number;
  limit: number;
  remaining: number;
  percent: number;
  exhausted: boolean;
}

export function computeUsage(plan: PlanId, used: number): Usage {
  const limit = PLANS[plan].analysesPerMonth;
  const remaining = Math.max(0, limit - used);
  return {
    used,
    limit,
    remaining,
    percent: Math.min(100, Math.round((used / limit) * 100)),
    exhausted: remaining === 0,
  };
}

/**
 * Splits raw pasted feedback into individual entries: one per non-empty line,
 * or per blank-line-separated paragraph when entries span multiple lines.
 */
export function splitFeedback(raw: string): string[] {
  const text = raw.replace(/\r\n/g, "\n").trim();
  if (!text) return [];
  const byParagraph = text.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
  if (byParagraph.length > 1) return byParagraph;
  return text.split("\n").map((s) => s.trim()).filter(Boolean);
}
