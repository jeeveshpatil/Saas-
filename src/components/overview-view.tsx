import { FileText, MessageSquareText, Plus, Smile, Sparkles } from "lucide-react";
import type { ComponentType } from "react";
import { ButtonLink, Card, CardHeader } from "@/components/ui";
import { SentimentBreakdown, SentimentTrend, ThemeBars } from "@/components/charts";
import { AnalysesTable } from "@/components/analyses-table";
import { UsageMeter } from "@/components/usage-meter";
import type { DashboardSummary } from "@/lib/aggregate";
import type { Usage } from "@/lib/plans";
import { formatScore } from "@/lib/sentiment";

export function OverviewView({
  data,
  usage,
  firstName,
  analyzeHref = "/dashboard/analyze",
  historyHref = "/dashboard/history",
  hrefFor,
}: {
  data: DashboardSummary;
  usage: Usage;
  firstName?: string;
  analyzeHref?: string;
  historyHref?: string;
  hrefFor?: (id: string) => string;
}) {
  const { analyses } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {firstName ? `Welcome back, ${firstName}` : "Overview"}
          </h1>
          <p className="mt-1 text-sm text-muted">What your customers have been saying.</p>
        </div>
        <ButtonLink href={analyzeHref}>
          <Plus className="size-4" aria-hidden /> New analysis
        </ButtonLink>
      </div>

      {analyses.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat icon={FileText} label="Total analyses" value={analyses.length.toLocaleString()} />
            <Stat
              icon={MessageSquareText}
              label="Feedback entries analysed"
              value={data.totalEntries.toLocaleString()}
            />
            <Stat
              icon={Smile}
              label="Average sentiment"
              value={data.avgSentiment === null ? "—" : formatScore(data.avgSentiment)}
              hint="weighted by entries, −1 to +1"
            />
            <Card className="p-5">
              <UsageMeter usage={usage} />
              <p className="mt-3 text-xs text-muted">
                {usage.remaining} remaining · resets on the 1st
              </p>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <Card>
              <CardHeader title="Sentiment over time" description="Overall score of each analysis" />
              <div className="p-5">
                <SentimentTrend data={data.trend} />
              </div>
            </Card>
            <Card>
              <CardHeader title="Recurring themes" description="Mentions across all analyses" />
              <div className="p-5">
                <ThemeBars themes={data.topThemes} />
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Sentiment mix"
              description="Every feedback entry you've analysed, by polarity"
            />
            <div className="p-5">
              <SentimentBreakdown breakdown={data.breakdown} size="lg" />
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Recent analyses"
              action={
                <ButtonLink href={historyHref} variant="ghost" className="-my-1 px-2 py-1 text-xs">
                  View all
                </ButtonLink>
              }
            />
            <AnalysesTable analyses={analyses.slice(0, 5)} hrefFor={hrefFor} />
          </Card>
        </>
      )}
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2 text-sm text-muted">
        <Icon className="size-4" aria-hidden />
        {label}
      </div>
      <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </Card>
  );
}

function EmptyState() {
  return (
    <Card className="flex flex-col items-center px-6 py-16 text-center">
      <span className="grid size-12 place-items-center rounded-xl bg-accent-soft text-accent">
        <Sparkles className="size-6" aria-hidden />
      </span>
      <h2 className="mt-4 text-lg font-semibold">Run your first analysis</h2>
      <p className="mt-1 max-w-sm text-sm text-muted">
        Paste a batch of reviews, support tickets or survey answers. Claude will find the themes,
        score sentiment and suggest what to do next.
      </p>
      <ButtonLink href="/dashboard/analyze" className="mt-6">
        Analyse feedback
      </ButtonLink>
    </Card>
  );
}
