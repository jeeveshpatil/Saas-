"use client";

import Link from "next/link";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import { formatScore } from "@/lib/sentiment";
import { cn } from "@/components/ui";
import type { Sentiment } from "@/lib/ai/schema";

type TrendPoint = { id: string; title: string; date: string; score: number };

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });

/** Single-series line: sentiment score per analysis over time, zero baseline marked. */
export function SentimentTrend({ data }: { data: TrendPoint[] }) {
  if (data.length < 2) {
    return (
      <div className="grid h-72 place-items-center text-center text-sm text-muted">
        <p>
          Run at least two analyses to see your sentiment trend.
          <br />
          <Link href="/dashboard/analyze" className="font-medium text-accent hover:underline">
            Analyse feedback →
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="0" />
          <XAxis
            dataKey="date"
            tickFormatter={shortDate}
            tick={{ fill: "var(--muted)", fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            minTickGap={24}
          />
          <YAxis
            domain={[-1, 1]}
            ticks={[-1, -0.5, 0, 0.5, 1]}
            tickFormatter={(v: number) => (v === 0 ? "0" : formatScore(v))}
            tick={{ fill: "var(--muted)", fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={52}
          />
          <ReferenceLine y={0} stroke="var(--muted)" strokeOpacity={0.6} />
          <Tooltip
            content={TrendTooltip}
            cursor={{ stroke: "var(--muted)", strokeWidth: 1, strokeDasharray: "3 3" }}
          />
          <Line
            type="linear"
            dataKey="score"
            stroke="var(--accent)"
            strokeWidth={2}
            dot={{ r: 4, fill: "var(--accent)", stroke: "var(--surface)", strokeWidth: 2 }}
            activeDot={{ r: 6, fill: "var(--accent)", stroke: "var(--surface)", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function TrendTooltip({ active, payload }: TooltipContentProps) {
  const point = payload?.[0]?.payload as TrendPoint | undefined;
  if (!active || !point) return null;
  return (
    <div className="max-w-56 rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-lg">
      <p className="font-medium text-fg">{point.title}</p>
      <p className="mt-0.5 text-muted">{shortDate(point.date)}</p>
      <p className="mt-1.5 text-fg">
        Sentiment <span className="font-semibold tabular-nums">{formatScore(point.score)}</span>
      </p>
    </div>
  );
}

type Breakdown = { positive: number; neutral: number; negative: number };

const segments = [
  { key: "positive", label: "Positive", className: "bg-pos" },
  { key: "neutral", label: "Neutral", className: "bg-neu" },
  { key: "negative", label: "Negative", className: "bg-neg" },
] as const;

/** Stacked 100% bar with a legend that carries labels + counts (identity never color-only). */
export function SentimentBreakdown({ breakdown, size = "md" }: { breakdown: Breakdown; size?: "md" | "lg" }) {
  const total = breakdown.positive + breakdown.neutral + breakdown.negative;
  if (total === 0) {
    return <div className={cn("rounded-full bg-surface-2", size === "lg" ? "h-3" : "h-2")} />;
  }
  return (
    <div>
      <div className={cn("flex gap-0.5 overflow-hidden rounded-full", size === "lg" ? "h-3" : "h-2")}>
        {segments.map((s) =>
          breakdown[s.key] > 0 ? (
            <div
              key={s.key}
              className={cn(s.className, "first:rounded-l-full last:rounded-r-full")}
              style={{ width: `${(breakdown[s.key] / total) * 100}%` }}
              title={`${s.label}: ${breakdown[s.key]} (${Math.round((breakdown[s.key] / total) * 100)}%)`}
            />
          ) : null,
        )}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {segments.map((s) => (
          <li key={s.key} className="flex items-center gap-1.5">
            <span className={cn("size-2 rounded-full", s.className)} aria-hidden />
            {s.label}
            <span className="font-medium text-fg tabular-nums">
              {breakdown[s.key]} · {Math.round((breakdown[s.key] / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const themeBar: Record<Sentiment, string> = {
  positive: "bg-pos",
  negative: "bg-neg",
  neutral: "bg-neu",
  mixed: "bg-neu",
};

/** Horizontal bar list of themes; bar color encodes the theme's overall polarity. */
export function ThemeBars({
  themes,
}: {
  themes: { name: string; mentions: number; sentiment: Sentiment }[];
}) {
  if (themes.length === 0) {
    return <p className="py-10 text-center text-sm text-muted">Themes will appear after your first analysis.</p>;
  }
  const max = Math.max(...themes.map((t) => t.mentions), 1);
  return (
    <div>
      <ul className="space-y-3.5">
        {themes.map((t) => (
          <li key={t.name} title={`${t.name}: ${t.mentions} mentions, ${t.sentiment}`}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate">{t.name}</span>
              <span className="shrink-0 text-muted tabular-nums">{t.mentions}</span>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-surface-2">
              <div
                className={cn("h-full rounded-full", themeBar[t.sentiment])}
                style={{ width: `${Math.max(4, (t.mentions / max) * 100)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
      <ul className="mt-5 flex gap-4 text-xs text-muted">
        <li className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-pos" aria-hidden />Mostly positive</li>
        <li className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-neu" aria-hidden />Mixed</li>
        <li className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-neg" aria-hidden />Mostly negative</li>
      </ul>
    </div>
  );
}
