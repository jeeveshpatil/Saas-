import { NextResponse } from "next/server";
import { z } from "zod";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { analyzeFeedback, AnalysisError, type AnalysisOutput } from "@/lib/ai/analyze";
import { basicAnalysis } from "@/lib/ai/basic-analyzer";
import { BASIC_MODEL } from "@/lib/ai/models";
import { aiEnabled } from "@/lib/env-server";
import { PLANS, splitFeedback, startOfUsagePeriod } from "@/lib/plans";

// Claude analyses of large batches can take a while.
export const maxDuration = 120;

const MAX_ENTRIES = 500;
// Largest plan allows 60k chars; JSON escaping can roughly double that. Reject anything bigger unread.
const MAX_BODY_BYTES = 256 * 1024;

const BodySchema = z.object({
  text: z.string().min(1, "Paste some feedback first."),
  title: z.string().max(120).optional(),
});

const json = (body: unknown, status = 200) => NextResponse.json(body, { status });

export async function POST(request: Request) {
  const { supabase, user } = await getUser();
  if (!user) return json({ error: "Please sign in." }, 401);

  // --- Bounded body read -------------------------------------------------
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return json({ error: "Request is too large." }, 413);
  const raw = await request.text();
  if (Buffer.byteLength(raw) > MAX_BODY_BYTES) return json({ error: "Request is too large." }, 413);

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return json({ error: "Invalid request." }, 400);
  }
  const parsed = BodySchema.safeParse(payload);
  if (!parsed.success) {
    return json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, 400);
  }
  const { text, title } = parsed.data;

  // --- Plan limits (validated before a usage slot is claimed) ------------
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("plan")
    .eq("id", user.id)
    .single();
  if (profileError || !profile) return json({ error: "Profile not found." }, 404);
  const plan = PLANS[profile.plan];

  if (text.length > plan.maxInputChars) {
    return json(
      {
        error: `The ${plan.name} plan allows up to ${plan.maxInputChars.toLocaleString()} characters per analysis (you sent ${text.length.toLocaleString()}).`,
        code: "input_too_large",
      },
      413,
    );
  }

  const entries = splitFeedback(text);
  if (entries.length === 0) return json({ error: "Paste some feedback first." }, 400);
  if (entries.length > MAX_ENTRIES) {
    return json({ error: `Please analyse at most ${MAX_ENTRIES} entries at a time.` }, 413);
  }

  // --- Atomically claim one usage slot -----------------------------------
  // Done in Postgres under a per-user lock, so parallel requests can't exceed
  // the quota, and counted from an append-only ledger, so deleting analyses
  // doesn't give quota back.
  const admin = createAdminClient();
  const { data: usageId, error: claimError } = await admin.rpc("claim_usage_slot", {
    p_user_id: user.id,
    p_limit: plan.analysesPerMonth,
    p_since: startOfUsagePeriod().toISOString(),
  });
  if (claimError) {
    console.error("Failed to claim usage slot", claimError);
    return json({ error: "Could not check usage. Please retry." }, 500);
  }
  if (!usageId) {
    return json(
      {
        error: `You've used all ${plan.analysesPerMonth} analyses on the ${plan.name} plan this month.`,
        code: "quota_exceeded",
      },
      402,
    );
  }

  // --- Run the analysis ---------------------------------------------------
  let output: AnalysisOutput;
  try {
    output = aiEnabled()
      ? await analyzeFeedback(entries)
      : // No API key: free keyword-based analyzer with the same result shape.
        { result: basicAnalysis(entries), model: BASIC_MODEL, inputTokens: 0, outputTokens: 0 };
  } catch (error) {
    const refundable = !(error instanceof AnalysisError) || error.refundable;
    if (refundable) {
      await admin.from("usage_events").delete().eq("id", usageId);
    }
    if (error instanceof AnalysisError) return json({ error: error.message }, error.status);
    console.error("Unexpected analysis error", error);
    return json({ error: "Something went wrong." }, 500);
  }

  const { data: row, error: insertError } = await admin
    .from("analyses")
    .insert({
      user_id: user.id,
      title: title?.trim() || output.result.title.slice(0, 120),
      input_text: text,
      item_count: entries.length,
      sentiment_score: output.result.sentiment_score,
      result: output.result,
      model: output.model,
      input_tokens: output.inputTokens,
      output_tokens: output.outputTokens,
    })
    .select("id")
    .single();

  if (insertError || !row) {
    console.error("Failed to save analysis", insertError);
    // Tokens were spent, but the user got nothing: refund the slot.
    await admin.from("usage_events").delete().eq("id", usageId);
    return json({ error: "Could not save the analysis. Please retry." }, 500);
  }

  return json({ id: row.id });
}
