import { z } from "zod";

// Shape Claude must return (enforced with structured outputs) and what we store in analyses.result.
export const SentimentLabel = z.enum(["positive", "neutral", "negative", "mixed"]);

export const AnalysisResultSchema = z.object({
  title: z
    .string()
    .describe("A short, specific title for this batch of feedback (max ~60 chars)."),
  summary: z
    .string()
    .describe("2-4 sentence executive summary of what customers are saying."),
  sentiment_score: z
    .number()
    .describe("Overall sentiment from -1 (very negative) to 1 (very positive)."),
  sentiment_breakdown: z
    .object({
      positive: z.number().int(),
      neutral: z.number().int(),
      negative: z.number().int(),
    })
    .describe("How many individual feedback entries fall into each bucket. Must sum to the number of entries."),
  themes: z
    .array(
      z.object({
        name: z.string().describe("2-4 word theme label, e.g. 'Slow onboarding'."),
        description: z.string().describe("One sentence explaining the theme."),
        mentions: z.number().int().describe("Number of entries that mention this theme."),
        sentiment: SentimentLabel,
        quotes: z
          .array(z.string())
          .describe("1-3 short verbatim quotes from the feedback that illustrate the theme."),
      }),
    )
    .describe("3-8 themes, ordered by number of mentions, most first."),
  action_items: z
    .array(
      z.object({
        title: z.string().describe("Imperative, concrete next step."),
        rationale: z.string().describe("Why, grounded in the feedback."),
        priority: z.enum(["high", "medium", "low"]),
      }),
    )
    .describe("2-5 prioritised recommendations."),
});

export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;
export type Sentiment = z.infer<typeof SentimentLabel>;
