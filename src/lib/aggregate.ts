import type { Analysis } from "@/lib/database.types";
import type { Sentiment } from "@/lib/ai/schema";

export type AnalysisSummary = Pick<
  Analysis,
  "id" | "title" | "item_count" | "sentiment_score" | "created_at"
> & { result: Pick<Analysis["result"], "themes" | "sentiment_breakdown"> };

export interface ThemeAggregate {
  name: string;
  mentions: number;
  sentiment: Sentiment;
}

export function summarize(analyses: AnalysisSummary[]) {
  const totalEntries = analyses.reduce((sum, a) => sum + a.item_count, 0);
  const breakdown = analyses.reduce(
    (acc, a) => {
      acc.positive += a.result.sentiment_breakdown.positive;
      acc.neutral += a.result.sentiment_breakdown.neutral;
      acc.negative += a.result.sentiment_breakdown.negative;
      return acc;
    },
    { positive: 0, neutral: 0, negative: 0 },
  );

  // Weighted by entries so a 200-ticket batch counts more than a 5-review one.
  const avgSentiment =
    totalEntries > 0
      ? analyses.reduce((sum, a) => sum + a.sentiment_score * a.item_count, 0) / totalEntries
      : null;

  return {
    analyses,
    totalEntries,
    breakdown,
    avgSentiment,
    topThemes: aggregateThemes(analyses).slice(0, 6),
    trend: [...analyses]
      .reverse()
      .map((a) => ({ id: a.id, title: a.title, date: a.created_at, score: a.sentiment_score })),
  };
}

export type DashboardSummary = ReturnType<typeof summarize>;

/** Merges themes across analyses by case-insensitive name. */
export function aggregateThemes(analyses: AnalysisSummary[]): ThemeAggregate[] {
  const map = new Map<string, { name: string; mentions: number; score: number }>();
  const toScore: Record<Sentiment, number> = { positive: 1, mixed: 0, neutral: 0, negative: -1 };

  for (const a of analyses) {
    for (const t of a.result.themes) {
      const key = t.name.trim().toLowerCase();
      const entry = map.get(key) ?? { name: t.name, mentions: 0, score: 0 };
      entry.mentions += t.mentions;
      entry.score += toScore[t.sentiment] * t.mentions;
      map.set(key, entry);
    }
  }

  return [...map.values()]
    .map(({ name, mentions, score }) => {
      const avg = mentions ? score / mentions : 0;
      const sentiment: Sentiment = avg > 0.25 ? "positive" : avg < -0.25 ? "negative" : "mixed";
      return { name, mentions, sentiment };
    })
    .sort((a, b) => b.mentions - a.mentions);
}
