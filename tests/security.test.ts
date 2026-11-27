import { test } from "node:test";
import assert from "node:assert/strict";
import { safeRedirectPath } from "../src/lib/safe-redirect.ts";

test("safeRedirectPath keeps same-site paths", () => {
  assert.equal(safeRedirectPath("/dashboard/billing"), "/dashboard/billing");
  assert.equal(safeRedirectPath("/dashboard?tab=1#x"), "/dashboard?tab=1#x");
});

test("safeRedirectPath blocks open-redirect tricks", () => {
  for (const evil of [
    "//evil.com",
    "/\\evil.com",
    "/\\/evil.com",
    "/\t/evil.com",
    "/\n/evil.com",
    "https://evil.com",
    "javascript:alert(1)",
    "evil.com",
    "",
  ]) {
    assert.equal(safeRedirectPath(evil), "/dashboard", `should block ${JSON.stringify(evil)}`);
  }
  assert.equal(safeRedirectPath(null), "/dashboard");
  assert.equal(safeRedirectPath(42), "/dashboard");
});
