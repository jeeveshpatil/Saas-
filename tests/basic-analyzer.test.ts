import { test } from "node:test";
import assert from "node:assert/strict";
import { basicAnalysis, labelFor, scoreEntry } from "../src/lib/ai/basic-analyzer.ts";

const SAMPLE = [
  "The new editor is fantastic, so much faster than before. Huge improvement!",
  "Took me almost an hour to figure out how to invite my team. Onboarding needs work.",
  "App crashes every time I export a large report to PDF.",
  "Billing charged me twice this month. Got a refund but it was stressful.",
  "Support replied in 10 minutes and fixed my issue. Really impressed.",
  "Mobile app is fine, nothing special.",
];

test("labels obvious sentiment, including negation", () => {
  assert.equal(labelFor(scoreEntry("I love it, works great")), "positive");
  assert.equal(labelFor(scoreEntry("It keeps crashing and it's slow")), "negative");
  assert.equal(labelFor(scoreEntry("The dashboard is not fast at all")), "negative");
  assert.equal(labelFor(scoreEntry("Mobile app is fine, nothing special.")), "neutral");
  for (const e of SAMPLE) {
    const s = scoreEntry(e);
    assert.ok(s >= -1 && s <= 1, `score out of range for ${e}`);
  }
});

test("result is internally consistent", () => {
  const r = basicAnalysis(SAMPLE);
  const { positive, neutral, negative } = r.sentiment_breakdown;
  assert.equal(positive + neutral + negative, SAMPLE.length);
  assert.ok(r.sentiment_score >= -1 && r.sentiment_score <= 1);
  assert.ok(r.themes.length >= 1 && r.themes.length <= 8);
  assert.ok(r.action_items.length >= 2 && r.action_items.length <= 5);
  assert.equal(r.themes.reduce((n, t) => n + t.mentions, 0), SAMPLE.length, "each entry in exactly one theme");
  for (let i = 1; i < r.themes.length; i++) assert.ok(r.themes[i - 1].mentions >= r.themes[i].mentions);
  // Quotes come from the feedback itself.
  for (const t of r.themes) for (const q of t.quotes) {
    assert.ok(SAMPLE.some((e) => e.startsWith(q.replace(/…$/, ""))), `quote not from input: ${q}`);
  }
});

test("routes entries to the most specific theme", () => {
  const r = basicAnalysis(SAMPLE);
  const themeOf = (needle: string) => r.themes.find((t) => t.quotes.some((q) => q.includes(needle)))?.name;
  assert.equal(themeOf("crashes"), "Bugs & reliability");
  assert.equal(themeOf("charged me twice"), "Billing & payments");
  assert.equal(themeOf("invite my team"), "Onboarding & setup");
});

test("handles a single entry and uncategorised text", () => {
  const r = basicAnalysis(["Lorem ipsum dolor sit amet"]);
  assert.equal(r.themes[0].name, "Other feedback");
  assert.equal(r.sentiment_breakdown.neutral, 1);
  assert.ok(r.action_items.length >= 2);
});
