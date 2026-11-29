// Free, offline feedback analyzer used when no Anthropic API key is configured.
// Keyword- and lexicon-based: far simpler than Claude, but it returns the same
// AnalysisResult shape, so the whole product works at zero cost.
// Type-only import (erased at runtime) so tests/basic-analyzer.test.ts can import this file directly.
import type { AnalysisResult, Sentiment } from "./schema";

type Label = "positive" | "neutral" | "negative";

// ---------------------------------------------------------------------------
// Sentiment lexicon. A trailing * means "prefix match" (crash* → crashes, crashed).
// ---------------------------------------------------------------------------
const POSITIVE = [
  "love*", "great", "fantastic", "amazing", "awesome", "excellent", "impress*", "best",
  "good", "nice", "helpful", "fast", "faster", "quick", "quickly", "easy", "easier",
  "intuitive", "smooth", "reliable", "happy", "glad", "enjoy*", "perfect", "brilliant",
  "recommend*", "improvement", "improved", "useful", "saves", "saved", "wonderful",
  "thanks", "thank", "solid", "clean", "beautiful", "favorite", "favourite", "fixed",
];
const NEGATIVE = [
  "hate*", "terrible", "awful", "horrible", "bad", "worse", "worst", "slow", "slower",
  "slowly", "crash*", "bug", "bugs", "buggy", "broken", "fail*", "error*", "confus*",
  "hard", "difficult", "frustrat*", "annoy*", "problem*", "issue*", "stuck", "lag*",
  "expensive", "overpriced", "refund*", "missing", "outdated", "dealbreaker",
  "disappoint*", "poor", "unusable", "useless", "complicated", "unclear", "stressful",
  "twice", "skipped", "freez*", "glitch*", "timeout*",
];
const NEGATORS = new Set([
  "not", "no", "never", "don't", "doesn't", "didn't", "isn't", "wasn't", "aren't",
  "can't", "cannot", "won't", "couldn't", "shouldn't", "without",
]);
// Multi-word cues the word lexicon misses.
const NEGATIVE_PHRASES = ["needs work", "no idea", "took me", "hard to", "not sure how", "dealbreaker"];
const NEUTRALIZING_PHRASES = ["nothing special", "not bad"];

function matchesWord(token: string, pattern: string): boolean {
  return pattern.endsWith("*") ? token.startsWith(pattern.slice(0, -1)) : token === pattern;
}
const isPositive = (t: string) => POSITIVE.some((p) => matchesWord(t, p));
const isNegative = (t: string) => NEGATIVE.some((p) => matchesWord(t, p));

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .split(/[^a-z0-9']+/)
    .filter(Boolean);
}

/** Returns a score in [-1, 1] for one feedback entry. */
export function scoreEntry(text: string): number {
  const tokens = tokenize(text);
  const lower = ` ${tokens.join(" ")} `;
  let score = 0;
  let sawNegatorWithoutSentiment = false;

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (NEGATORS.has(t)) {
      const window = tokens.slice(i + 1, i + 4);
      if (!window.some((w) => isPositive(w) || isNegative(w))) sawNegatorWithoutSentiment = true;
      continue;
    }
    let weight = isPositive(t) ? 1 : isNegative(t) ? -1 : 0;
    if (weight === 0) continue;
    // Negation within the previous 3 tokens flips polarity ("not fast" → negative).
    if (tokens.slice(Math.max(0, i - 3), i).some((w) => NEGATORS.has(w))) weight = -weight;
    // Clauses after "but" usually carry the real opinion.
    if (tokens.slice(0, i).includes("but")) weight *= 1.5;
    score += weight;
  }

  for (const phrase of NEGATIVE_PHRASES) if (lower.includes(` ${phrase} `)) score -= 1;
  if (sawNegatorWithoutSentiment) score -= 0.5; // "search doesn't find…", "can't tell…"
  for (const phrase of NEUTRALIZING_PHRASES) if (lower.includes(` ${phrase} `)) score = 0;

  return Math.max(-1, Math.min(1, score / 2));
}

export function labelFor(score: number): Label {
  if (score > 0.2) return "positive";
  if (score < -0.2) return "negative";
  return "neutral";
}

// ---------------------------------------------------------------------------
// Theme catalogue (typical product-feedback topics)
// ---------------------------------------------------------------------------
interface ThemeDef {
  name: string;
  description: string;
  keywords: string[]; // single words (with optional *) or multi-word phrases
  fix: string; // action when customers are unhappy
  keep: string; // action when customers are happy
  boost?: number; // extra weight: a crash or billing error defines the entry more than a feature word
}

const THEMES: ThemeDef[] = [
  {
    name: "Onboarding & setup",
    description: "Getting started: sign-up, setup steps, inviting the team and first-run experience.",
    keywords: ["onboard*", "setup", "set up", "wizard", "getting started", "invit*", "signup", "sign up", "first time"],
    fix: "Simplify onboarding and the first-run setup",
    keep: "Showcase the smooth onboarding in marketing",
  },
  {
    name: "Pricing & plans",
    description: "How plans are priced, packaged and compared.",
    keywords: ["pric*", "plan", "plans", "tier*", "expensive", "cost*", "enterprise", "overpriced", "pay"],
    fix: "Clarify plan differences and revisit packaging",
    keep: "Keep pricing simple; it's a selling point",
  },
  {
    name: "Billing & payments",
    description: "Charges, invoices, refunds and payment methods.",
    keywords: ["billing", "billed", "charg*", "invoice*", "refund*", "payment*", "card"],
    fix: "Audit billing for errors and make charges transparent",
    keep: "Maintain the reliable billing experience",
    boost: 1,
  },
  {
    name: "Performance & speed",
    description: "How fast the product loads and responds.",
    keywords: ["slow*", "fast", "faster", "speed", "load*", "lag*", "performance", "quick*", "sluggish"],
    fix: "Profile and speed up the slowest screens",
    keep: "Protect performance as new features ship",
  },
  {
    name: "Bugs & reliability",
    description: "Crashes, errors and things that don't work as expected.",
    keywords: ["crash*", "bug*", "broken", "error*", "fail*", "freez*", "glitch*", "timeout*", "times out"],
    fix: "Prioritise fixing the reported crashes and errors",
    keep: "Keep up the stability work",
    boost: 1,
  },
  {
    name: "Customer support",
    description: "Experiences with the support team and response times.",
    keywords: ["support", "replied", "reply", "response time", "customer service", "help desk", "agent*"],
    fix: "Review support response times and escalation paths",
    keep: "Highlight responsive support as a differentiator",
  },
  {
    name: "Ease of use & design",
    description: "Usability, interface design and how intuitive the product feels.",
    keywords: ["easy", "intuitive", "confus*", "ui", "ux", "design", "interface", "dark mode", "shortcut*", "layout", "editor"],
    fix: "Run usability tests on the confusing flows",
    keep: "Double down on the design customers love",
  },
  {
    name: "Features & integrations",
    description: "Requests and feedback about specific features and integrations.",
    keywords: ["integration*", "slack", "export*", "csv", "api", "sso", "feature*", "search", "would pay"],
    fix: "Evaluate the most-requested features and integrations",
    keep: "Promote the features customers rely on",
  },
  {
    name: "Mobile app",
    description: "Feedback about the iOS and Android apps.",
    keywords: ["mobile", "ios", "android", "iphone", "app store", "phone"],
    fix: "Fix the top issues in the mobile app",
    keep: "Keep the mobile app's quality high",
  },
  {
    name: "Docs & learning",
    description: "Documentation, tutorials and help content.",
    keywords: ["docs", "documentation", "tutorial*", "video*", "guide*", "help article*"],
    fix: "Update documentation and tutorials to match the current product",
    keep: "Keep documentation current",
  },
];

const OTHER: ThemeDef = {
  name: "Other feedback",
  description: "Entries that didn't match a common topic. Worth a manual read.",
  keywords: [],
  fix: "Review uncategorised feedback manually",
  keep: "Review uncategorised feedback for new opportunities",
};

/** Number of a theme's keywords that appear in the entry. */
function themeHits(tokens: string[], theme: ThemeDef): number {
  const lower = ` ${tokens.join(" ")} `;
  return theme.keywords.filter((k) =>
    k.includes(" ") ? lower.includes(` ${k} `) : tokens.some((t) => matchesWord(t, k)),
  ).length;
}

// Tie-break order when an entry matches several themes equally: specific, actionable
// problems first, broad buckets ("features", "ease of use") last.
const PRIORITY = [
  "Bugs & reliability",
  "Billing & payments",
  "Onboarding & setup",
  "Pricing & plans",
  "Performance & speed",
  "Customer support",
  "Docs & learning",
  "Mobile app",
  "Ease of use & design",
  "Features & integrations",
];

/** Each entry goes to its single best-matching theme (most keyword hits, then priority). */
function bestTheme(tokens: string[]): ThemeDef {
  let best: ThemeDef = OTHER;
  let bestHits = 0;
  for (const name of PRIORITY) {
    const theme = THEMES.find((t) => t.name === name)!;
    const raw = themeHits(tokens, theme);
    const hits = raw > 0 ? raw + (theme.boost ?? 0) : 0;
    if (hits > bestHits) {
      best = theme;
      bestHits = hits;
    }
  }
  return best;
}

function truncate(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 20))}…`;
}

function themeSentiment(labels: Label[]): Sentiment {
  const pos = labels.filter((l) => l === "positive").length;
  const neg = labels.filter((l) => l === "negative").length;
  if (pos === 0 && neg === 0) return "neutral";
  if (pos >= neg * 2 && pos > 0) return "positive";
  if (neg >= pos * 2 && neg > 0) return "negative";
  return "mixed";
}

const pct = (n: number, total: number) => `${Math.round((n / total) * 100)}%`;

function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------
export function basicAnalysis(entries: string[]): AnalysisResult {
  const total = Math.max(entries.length, 1);
  const scored = entries.map((text) => {
    const score = scoreEntry(text);
    return { text, tokens: tokenize(text), score, label: labelFor(score) };
  });

  const breakdown = {
    positive: scored.filter((e) => e.label === "positive").length,
    neutral: scored.filter((e) => e.label === "neutral").length,
    negative: scored.filter((e) => e.label === "negative").length,
  };
  const sentimentScore = scored.reduce((sum, e) => sum + e.score, 0) / total;

  // Group entries by their best-matching theme.
  const groups = new Map<ThemeDef, typeof scored>();
  for (const entry of scored) {
    const theme = bestTheme(entry.tokens);
    groups.set(theme, [...(groups.get(theme) ?? []), entry]);
  }

  const themes = [...groups.entries()]
    .map(([def, members]) => {
      const sentiment = themeSentiment(members.map((m) => m.label));
      // Quote the entries that best illustrate the theme's overall tone.
      const ordered = [...members].sort((a, b) =>
        sentiment === "positive" ? b.score - a.score : a.score - b.score,
      );
      return {
        def,
        name: def.name,
        description: def.description,
        mentions: members.length,
        sentiment,
        quotes: ordered.slice(0, 2).map((m) => truncate(m.text)),
      };
    })
    .sort((a, b) => b.mentions - a.mentions || a.name.localeCompare(b.name))
    .slice(0, 8);

  const named = themes.filter((t) => t.def !== OTHER);
  const painPoints = named
    .filter((t) => t.sentiment === "negative" || t.sentiment === "mixed")
    .sort((a, b) => b.mentions - a.mentions);
  const strengths = named.filter((t) => t.sentiment === "positive");

  const actions: AnalysisResult["action_items"] = painPoints.slice(0, 3).map((t, i) => ({
    title: t.def.fix,
    rationale: `${t.mentions} of ${entries.length} entries mention ${t.name.toLowerCase()}, with ${
      t.sentiment === "negative" ? "mostly negative" : "mixed"
    } sentiment.`,
    priority: i === 0 || (i === 1 && t.mentions / total >= 0.2) ? "high" : "medium",
  }));
  if (strengths[0]) {
    actions.push({
      title: strengths[0].def.keep,
      rationale: `${strengths[0].mentions} entries are positive about ${strengths[0].name.toLowerCase()}.`,
      priority: "low",
    });
  }
  const other = themes.find((t) => t.def === OTHER);
  if (actions.length < 2 && other) {
    actions.push({
      title: OTHER.fix,
      rationale: `${other.mentions} ${other.mentions === 1 ? "entry doesn't" : "entries don't"} match a common topic and may hide new issues or ideas.`,
      priority: "medium",
    });
  }
  if (actions.length < 2) {
    actions.push({
      title: "Collect more feedback to confirm these patterns",
      rationale: "The batch is small or uniform; more entries will make the themes more reliable.",
      priority: "low",
    });
  }

  const topNames = named.slice(0, 3).map((t) => t.name.toLowerCase());
  const summaryParts = [
    `Analysed ${entries.length} ${entries.length === 1 ? "entry" : "entries"}: ${pct(breakdown.positive, total)} positive, ${pct(breakdown.neutral, total)} neutral and ${pct(breakdown.negative, total)} negative.`,
  ];
  if (topNames.length) summaryParts.push(`The most discussed topics are ${joinNames(topNames)}.`);
  if (painPoints[0]) {
    summaryParts.push(
      `The biggest pain point is ${painPoints[0].name.toLowerCase()} (${painPoints[0].mentions} ${painPoints[0].mentions === 1 ? "mention" : "mentions"}).`,
    );
  }
  if (strengths[0]) summaryParts.push(`Customers are happiest about ${strengths[0].name.toLowerCase()}.`);

  return {
    title: named[0] ? `Feedback analysis: ${named[0].name}` : `Feedback analysis (${entries.length} entries)`,
    summary: summaryParts.join(" "),
    sentiment_score: Math.round(sentimentScore * 100) / 100,
    sentiment_breakdown: breakdown,
    themes: themes.map(({ name, description, mentions, sentiment, quotes }) => ({
      name,
      description,
      mentions,
      sentiment,
      quotes,
    })),
    action_items: actions.slice(0, 5),
  };
}
