// Run with: npm test  (Node's built-in runner; Node >= 22.18 strips TS types natively)
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  computeUsage,
  planFromSubscriptionStatus,
  splitFeedback,
  startOfUsagePeriod,
} from "../src/lib/plans.ts";

test("computeUsage reports remaining quota and exhaustion", () => {
  assert.deepEqual(computeUsage("free", 2), {
    used: 2, limit: 5, remaining: 3, percent: 40, exhausted: false,
  });
  assert.equal(computeUsage("free", 5).exhausted, true);
  assert.equal(computeUsage("free", 9).remaining, 0);
  assert.equal(computeUsage("free", 9).percent, 100);
  assert.equal(computeUsage("pro", 5).exhausted, false);
});

test("planFromSubscriptionStatus unlocks Pro only for live subscriptions", () => {
  for (const s of ["active", "trialing", "past_due"]) assert.equal(planFromSubscriptionStatus(s), "pro");
  for (const s of ["canceled", "incomplete", "incomplete_expired", "unpaid", "paused", null, undefined]) {
    assert.equal(planFromSubscriptionStatus(s), "free");
  }
});

test("startOfUsagePeriod is the first of the month in UTC", () => {
  assert.equal(
    startOfUsagePeriod(new Date("2026-11-27T23:59:00Z")).toISOString(),
    "2026-11-01T00:00:00.000Z",
  );
});

test("splitFeedback splits by line, or by paragraph when entries span lines", () => {
  assert.deepEqual(splitFeedback("a\n\nb\n  \n"), ["a", "b"]);
  assert.deepEqual(splitFeedback("one\ntwo\r\nthree"), ["one", "two", "three"]);
  assert.deepEqual(splitFeedback("first line\ncontinues\n\nsecond"), ["first line\ncontinues", "second"]);
  assert.deepEqual(splitFeedback("   "), []);
});
