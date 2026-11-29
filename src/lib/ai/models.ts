// No imports: unit-tested directly by tests/models.test.ts.

/** Cheapest current Claude model (~$0.002 per analysis). Override with ANTHROPIC_MODEL. */
export const DEFAULT_MODEL = "claude-haiku-5-5";

// Models that accept the server-side refusal fallback (beta "server-side-fallback-2026-07-01").
// Haiku has no server-side fallback, so the parameter must not be sent for it.
const SERVER_FALLBACK_MODELS = new Set([
  "claude-opus-5-5",
  "claude-opus-5",
  "claude-sonnet-5-5",
  "claude-fable-5-2",
  "claude-fable-5-1",
]);

/** Recorded as the model for analyses made by the free built-in analyzer (no API key). */
export const BASIC_MODEL = "pulseboard-basic";

export function resolveModel(configured: string | undefined): string {
  const value = configured?.trim();
  return value ? value : DEFAULT_MODEL;
}

export function supportsServerFallback(model: string): boolean {
  return SERVER_FALLBACK_MODELS.has(model);
}
