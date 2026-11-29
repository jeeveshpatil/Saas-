import { test } from "node:test";
import assert from "node:assert/strict";
import { CAPTCHA_MISSING_MESSAGE, readCaptchaToken } from "../src/lib/captcha.ts";

function form(token?: string): FormData {
  const fd = new FormData();
  if (token !== undefined) fd.set("captchaToken", token);
  return fd;
}

test("readCaptchaToken returns the token when present", () => {
  assert.deepEqual(readCaptchaToken(form("tok_123"), true), { token: "tok_123" });
  assert.deepEqual(readCaptchaToken(form("tok_123"), false), { token: "tok_123" });
});

test("readCaptchaToken asks the user to tick the box when CAPTCHA is on and no token", () => {
  assert.deepEqual(readCaptchaToken(form(), true), { error: CAPTCHA_MISSING_MESSAGE });
  assert.deepEqual(readCaptchaToken(form(""), true), { error: CAPTCHA_MISSING_MESSAGE });
});

test("readCaptchaToken allows a missing token when CAPTCHA is off", () => {
  assert.deepEqual(readCaptchaToken(form(), false), { token: undefined });
  assert.deepEqual(readCaptchaToken(form(""), false), { token: undefined });
});
