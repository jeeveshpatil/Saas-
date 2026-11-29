"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, Loader2, Sparkles, Wand2 } from "lucide-react";
import { Button, ButtonLink, Card } from "@/components/ui";
import { splitFeedback } from "@/lib/plans";
import { SAMPLE_FEEDBACK } from "@/lib/sample-feedback";

export function AnalyzeForm({
  maxChars,
  quotaExhausted,
  planName,
  canUpgrade,
  usesClaude,
}: {
  maxChars: number;
  quotaExhausted: boolean;
  planName: string;
  canUpgrade: boolean;
  usesClaude: boolean;
}) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const [error, setError] = useState<{ message: string; upgrade?: boolean } | null>(null);
  const [pending, setPending] = useState(false);

  const entries = splitFeedback(text).length;
  const tooLong = text.length > maxChars;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, title: title || undefined }),
      });
      const body = (await res.json().catch(() => ({}))) as { id?: string; error?: string; code?: string };
      if (!res.ok || !body.id) {
        setError({
          message: body.error ?? "Something went wrong. Please try again.",
          upgrade: canUpgrade && (body.code === "quota_exceeded" || body.code === "input_too_large"),
        });
        setPending(false);
        return;
      }
      router.push(`/dashboard/analyses/${body.id}`);
      router.refresh();
    } catch {
      setError({ message: "Network error. Check your connection and try again." });
      setPending(false);
    }
  }

  if (quotaExhausted) {
    return (
      <Card className="flex flex-col items-center px-6 py-14 text-center">
        <AlertCircle className="size-8 text-warn" aria-hidden />
        <h2 className="mt-3 font-semibold">You&apos;ve reached this month&apos;s limit</h2>
        <p className="mt-1 max-w-sm text-sm text-muted">
          Your {planName} plan analyses reset on the 1st.
          {canUpgrade && " Upgrade to Pro for 200 analyses a month."}
        </p>
        {canUpgrade && (
          <ButtonLink href="/dashboard/billing" className="mt-6">
            View plans
          </ButtonLink>
        )}
      </Card>
    );
  }

  return (
    <form onSubmit={onSubmit}>
      <Card>
        <div className="space-y-4 p-5">
          <label className="block">
            <span className="text-sm font-medium">Title <span className="font-normal text-muted">(optional)</span></span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder="e.g. October App Store reviews — Claude will name it if you don't"
              className="mt-1.5 block w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
          </label>

          <div>
            <div className="flex items-end justify-between gap-2">
              <label htmlFor="feedback" className="text-sm font-medium">
                Customer feedback
              </label>
              <button
                type="button"
                onClick={() => setText(SAMPLE_FEEDBACK)}
                className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
              >
                <Wand2 className="size-3.5" aria-hidden /> Use sample data
              </button>
            </div>
            <textarea
              id="feedback"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={14}
              required
              placeholder={"One entry per line, or separate multi-line entries with a blank line.\n\nThe app is great but exporting is slow…\nSupport was super helpful!\n…"}
              className="mt-1.5 block w-full resize-y rounded-lg border border-border bg-surface px-3 py-2.5 font-mono text-[13px] leading-relaxed outline-none placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
            <div className="mt-1.5 flex justify-between text-xs text-muted">
              <span>{entries} {entries === 1 ? "entry" : "entries"} detected</span>
              <span className={tooLong ? "font-medium text-bad" : undefined}>
                {text.length.toLocaleString()} / {maxChars.toLocaleString()} characters
              </span>
            </div>
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg bg-bad/10 px-3 py-2.5 text-sm text-bad">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <p>
                {error.message}{" "}
                {error.upgrade && (
                  <Link href="/dashboard/billing" className="font-medium underline">
                    Upgrade to Pro
                  </Link>
                )}
              </p>
            </div>
          )}
        </div>
        <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-border px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-xs text-muted">
            {pending
              ? usesClaude
                ? "Claude is reading every entry. This usually takes 15–45 seconds."
                : "Analysing…"
              : usesClaude
                ? "Uses 1 analysis from your monthly quota."
                : "Uses 1 analysis from your monthly quota · basic keyword analysis (no AI key set)."}
          </p>
          <Button type="submit" disabled={pending || entries === 0 || tooLong}>
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
            {pending ? "Analysing…" : "Analyse feedback"}
          </Button>
        </div>
      </Card>
    </form>
  );
}
