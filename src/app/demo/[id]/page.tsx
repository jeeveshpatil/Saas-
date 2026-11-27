import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AnalysisView } from "@/components/analysis-view";
import { DEMO_ANALYSES } from "@/lib/demo-data";

export const metadata: Metadata = { title: "Demo analysis" };

export function generateStaticParams() {
  return DEMO_ANALYSES.map((a) => ({ id: a.id }));
}

export default async function DemoAnalysisPage({ params }: PageProps<"/demo/[id]">) {
  const { id } = await params;
  const analysis = DEMO_ANALYSES.find((a) => a.id === id);
  if (!analysis) notFound();
  return <AnalysisView analysis={analysis} backHref="/demo" />;
}
