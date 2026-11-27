import { NextResponse } from "next/server";
import { z } from "zod";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { analyzeFeedback, AnalysisError } from "@/lib/ai/analyze";
import { computeUsage, PLANS, splitFeedback, startOfUsagePeriod } from "@/lib/plans";

// Claude analyses of large batches can take a while.
export const maxDuration = 120;

const MAX_ENTRIES = 500;

const BodySchema = z.object({
  text: z.string().min(1, "Paste some feedback first."),
  title: z.string().max(120).optional(),
});

export async function POST(request: Request) {
  const { supabase, user } = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request." },
      { status: 400 },
    );
  }
  const { text, title } = parsed.data;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("plan")
    .eq("id", user.id)
    .single();
  if (profileError || !profile) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }
  const plan = PLANS[profile.plan];

  const { count, error: countError } = await supabase
    .from("analyses")
    .select("id", { count: "exact", head: true })
    .gte("created_at", startOfUsagePeriod().toISOString());
  if (countError) {
    return NextResponse.json({ error: "Could not check usage." }, { status: 500 });
  }

  const usage = computeUsage(plan.id, count ?? 0);
  if (usage.exhausted) {
    return NextResponse.json(
      {
        error: `You've used all ${usage.limit} analyses on the ${plan.name} plan this month.`,
        code: "quota_exceeded",
      },
      { status: 402 },
    );
  }

  if (text.length > plan.maxInputChars) {
    return NextResponse.json(
      {
        error: `The ${plan.name} plan allows up to ${plan.maxInputChars.toLocaleString()} characters per analysis (you sent ${text.length.toLocaleString()}).`,
        code: "input_too_large",
      },
      { status: 413 },
    );
  }

  const entries = splitFeedback(text);
  if (entries.length === 0) {
    return NextResponse.json({ error: "Paste some feedback first." }, { status: 400 });
  }
  if (entries.length > MAX_ENTRIES) {
    return NextResponse.json(
      { error: `Please analyse at most ${MAX_ENTRIES} entries at a time.` },
      { status: 413 },
    );
  }

  try {
    const output = await analyzeFeedback(entries);

    const { data: row, error: insertError } = await createAdminClient()
      .from("analyses")
      .insert({
        user_id: user.id,
        title: title?.trim() || output.result.title,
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
      return NextResponse.json({ error: "Could not save the analysis." }, { status: 500 });
    }

    return NextResponse.json({ id: row.id });
  } catch (error) {
    if (error instanceof AnalysisError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Unexpected analysis error", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
