import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Quote } from "lucide-react";
import { Badge, Card, CardHeader, cn } from "@/components/ui";
import { SentimentBreakdown } from "@/components/charts";
import { formatScore, scoreLabel, sentimentTone } from "@/lib/sentiment";
import type { Analysis } from "@/lib/database.types";
import { BASIC_MODEL } from "@/lib/ai/models";

const priorityStyle = {
  high: "border-l-neg",
  medium: "border-l-accent",
  low: "border-l-neu",
} as const;

export function AnalysisView({
  analysis,
  backHref = "/dashboard/history",
  actions,
}: {
  analysis: Analysis;
  backHref?: string;
  actions?: ReactNode;
}) {
  const { result } = analysis;
  const label = scoreLabel(analysis.sentiment_score);
  // Map score -1..1 onto 0..100% for the gauge marker.
  const markerPos = ((analysis.sentiment_score + 1) / 2) * 100;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link href={backHref} className="inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
          <ArrowLeft className="size-4" aria-hidden /> All analyses
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-balance">{analysis.title}</h1>
            <p className="mt-1 text-sm text-muted">
              {new Date(analysis.created_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}{" "}
              · {analysis.item_count} entries
            </p>
          </div>
          {actions}
        </div>
      </div>

      {analysis.model === BASIC_MODEL && (
        <p className="rounded-xl border border-border bg-surface-2 px-4 py-3 text-sm text-muted">
          <span className="font-medium text-fg">Basic analysis.</span> This was produced by the
          free built-in keyword analyzer. Add an Anthropic API key to get Claude&apos;s deeper
          analysis.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_1.5fr]">
        <Card className="p-5">
          <p className="text-sm text-muted">Overall sentiment</p>
          <div className="mt-1 flex items-baseline gap-3">
            <span className="text-5xl font-semibold tracking-tight tabular-nums">
              {formatScore(analysis.sentiment_score)}
            </span>
            <Badge tone={sentimentTone[label]}>{label}</Badge>
          </div>
          {/* Diverging gauge: red (−1) → gray (0) → blue (+1) */}
          <div className="mt-5" aria-hidden>
            <div className="relative">
              <div className="h-2 rounded-full bg-gradient-to-r from-neg via-neu-track to-pos" />
              <div
                className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-fg shadow"
                style={{ left: `${markerPos}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between text-xs text-muted">
              <span>−1</span>
              <span>0</span>
              <span>+1</span>
            </div>
          </div>
          <div className="mt-6">
            <SentimentBreakdown breakdown={result.sentiment_breakdown} />
          </div>
        </Card>

        <Card className="p-5">
          <p className="text-sm text-muted">Summary</p>
          <p className="mt-2 leading-relaxed text-pretty">{result.summary}</p>
        </Card>
      </div>

      <Card>
        <CardHeader title="Themes" description={`${result.themes.length} themes, by number of mentions`} />
        <ul className="grid gap-px bg-border sm:grid-cols-2">
          {result.themes.map((theme) => (
            <li key={theme.name} className="bg-surface p-5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-medium">{theme.name}</h3>
                <Badge tone={sentimentTone[theme.sentiment]}>{theme.sentiment}</Badge>
              </div>
              <p className="mt-1 text-sm text-muted">{theme.description}</p>
              <p className="mt-2 text-xs font-medium text-muted tabular-nums">
                {theme.mentions} of {analysis.item_count} entries
              </p>
              {theme.quotes.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {theme.quotes.map((q) => (
                    <li key={q} className="flex gap-2 rounded-lg bg-surface-2 px-3 py-2 text-sm">
                      <Quote className="mt-0.5 size-3.5 shrink-0 text-muted" aria-hidden />
                      <span className="italic">{q}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <CardHeader title="Recommended actions" description="Prioritised by expected impact" />
        <ol className="space-y-3 p-5">
          {result.action_items.map((item, i) => (
            <li
              key={item.title}
              className={cn("rounded-lg border border-l-4 border-border bg-surface p-4", priorityStyle[item.priority])}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="font-medium">{item.title}</h3>
                <Badge tone={item.priority === "high" ? "negative" : item.priority === "medium" ? "accent" : "neutral"}>
                  {item.priority} priority
                </Badge>
              </div>
              <p className="mt-1.5 text-sm text-muted">{item.rationale}</p>
            </li>
          ))}
        </ol>
      </Card>

      <details className="group rounded-xl border border-border bg-surface">
        <summary className="cursor-pointer list-none px-5 py-4 text-sm font-semibold">
          Original feedback <span className="font-normal text-muted">({analysis.item_count} entries)</span>
        </summary>
        <pre className="max-h-96 overflow-auto border-t border-border px-5 py-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-muted">
          {analysis.input_text}
        </pre>
      </details>

      <p className="text-center text-xs text-muted">
        {analysis.model === BASIC_MODEL ? (
          "Analysed by the built-in keyword analyzer"
        ) : (
          <>
            Analysed by {analysis.model} · {analysis.input_tokens.toLocaleString()} input /{" "}
            {analysis.output_tokens.toLocaleString()} output tokens
          </>
        )}
      </p>
    </div>
  );
}
