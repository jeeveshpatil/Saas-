import type { Sentiment } from "@/lib/ai/schema";

export function formatScore(score: number): string {
  const rounded = Math.round(score * 100) / 100;
  return `${rounded > 0 ? "+" : rounded < 0 ? "−" : "±"}${Math.abs(rounded).toFixed(2)}`;
}

export function scoreLabel(score: number): Sentiment {
  if (score >= 0.2) return "positive";
  if (score <= -0.2) return "negative";
  return "neutral";
}

export const sentimentTone = {
  positive: "positive",
  negative: "negative",
  neutral: "neutral",
  mixed: "mixed",
} as const satisfies Record<Sentiment, string>;

export const sentimentBarClass: Record<Sentiment, string> = {
  positive: "bg-pos",
  negative: "bg-neg",
  neutral: "bg-neu",
  mixed: "bg-neu",
};
