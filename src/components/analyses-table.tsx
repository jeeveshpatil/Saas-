import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui";
import { formatScore, scoreLabel, sentimentTone } from "@/lib/sentiment";
import type { AnalysisSummary } from "@/lib/aggregate";

export function AnalysesTable({
  analyses,
  hrefFor = (id) => `/dashboard/analyses/${id}`,
}: {
  analyses: AnalysisSummary[];
  hrefFor?: (id: string) => string;
}) {
  return (
    <ul className="divide-y divide-border">
      {analyses.map((a) => {
        const label = scoreLabel(a.sentiment_score);
        return (
          <li key={a.id}>
            <Link
              href={hrefFor(a.id)}
              className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-surface-2"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{a.title}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {new Date(a.created_at).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}{" "}
                  · {a.item_count} entries · {a.result.themes.length} themes
                </p>
              </div>
              <span className="hidden text-sm font-medium tabular-nums sm:block">
                {formatScore(a.sentiment_score)}
              </span>
              <Badge tone={sentimentTone[label]}>{label}</Badge>
              <ChevronRight className="size-4 text-muted" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
