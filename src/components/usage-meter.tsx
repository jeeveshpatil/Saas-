import type { Usage } from "@/lib/plans";
import { cn } from "@/components/ui";

export function UsageMeter({ usage, compact }: { usage: Usage; compact?: boolean }) {
  const tone = usage.exhausted ? "bg-bad" : usage.percent >= 80 ? "bg-warn" : "bg-accent";
  return (
    <div>
      <div className={cn("flex items-baseline justify-between", compact ? "text-xs" : "text-sm")}>
        <span className="text-muted">Analyses this month</span>
        <span className="font-medium tabular-nums">
          {usage.used} / {usage.limit}
        </span>
      </div>
      <div
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={usage.limit}
        aria-valuenow={usage.used}
        aria-label="Analyses used this month"
      >
        <div className={cn("h-full rounded-full transition-all", tone)} style={{ width: `${usage.percent}%` }} />
      </div>
    </div>
  );
}
