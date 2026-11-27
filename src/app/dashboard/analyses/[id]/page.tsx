import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui";
import { AnalysisView } from "@/components/analysis-view";
import { getSession } from "@/lib/data";
import { deleteAnalysis } from "./actions";

export const metadata: Metadata = { title: "Analysis" };

export default async function AnalysisPage({ params }: PageProps<"/dashboard/analyses/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase } = await getSession();
  const { data: analysis } = await supabase.from("analyses").select("*").eq("id", id).maybeSingle();
  if (!analysis) notFound();

  return (
    <AnalysisView
      analysis={analysis}
      actions={
        <form action={deleteAnalysis.bind(null, analysis.id)}>
          <Button variant="danger" className="py-1.5">
            <Trash2 className="size-4" aria-hidden /> Delete
          </Button>
        </form>
      }
    />
  );
}
