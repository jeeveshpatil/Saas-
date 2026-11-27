import type { Metadata } from "next";
import { OverviewView } from "@/components/overview-view";
import { summarize } from "@/lib/aggregate";
import { computeUsage } from "@/lib/plans";
import { DEMO_ANALYSES } from "@/lib/demo-data";

export const metadata: Metadata = { title: "Live demo" };

export default function DemoPage() {
  return (
    <OverviewView
      data={summarize(DEMO_ANALYSES)}
      usage={computeUsage("pro", 6)}
      firstName="Ada"
      analyzeHref="/signup"
      historyHref="/demo"
      hrefFor={(id) => `/demo/${id}`}
    />
  );
}
