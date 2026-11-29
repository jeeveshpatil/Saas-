import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_MODEL, resolveModel, supportsServerFallback } from "../src/lib/ai/models.ts";

test("defaults to Claude Haiku 5.5 when ANTHROPIC_MODEL is unset or blank", () => {
  assert.equal(DEFAULT_MODEL, "claude-haiku-5-5");
  assert.equal(resolveModel(undefined), "claude-haiku-5-5");
  assert.equal(resolveModel("   "), "claude-haiku-5-5");
  assert.equal(resolveModel(" claude-opus-5-5 "), "claude-opus-5-5");
});

test("server-side refusal fallback is only sent to models that support it", () => {
  assert.equal(supportsServerFallback("claude-haiku-5-5"), false);
  assert.equal(supportsServerFallback("claude-opus-5-5"), true);
  assert.equal(supportsServerFallback("claude-sonnet-5-5"), true);
});
