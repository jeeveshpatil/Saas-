import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { ButtonLink, Card } from "@/components/ui";
import { AnalysesTable } from "@/components/analyses-table";
import { getDashboardData } from "@/lib/data";

export const metadata: Metadata = { title: "History" };

export default async function HistoryPage() {
  const { analyses } = await getDashboardData();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">History</h1>
          <p className="mt-1 text-sm text-muted">Every analysis you&apos;ve run, newest first.</p>
        </div>
        <ButtonLink href="/dashboard/analyze">
          <Plus className="size-4" aria-hidden /> New analysis
        </ButtonLink>
      </div>
      <Card>
        {analyses.length > 0 ? (
          <AnalysesTable analyses={analyses} />
        ) : (
          <p className="px-5 py-16 text-center text-sm text-muted">No analyses yet.</p>
        )}
      </Card>
    </div>
  );
}
