import type { Metadata } from "next";
import { OverviewView } from "@/components/overview-view";
import { getDashboardData } from "@/lib/data";

export const metadata: Metadata = { title: "Overview" };

export default async function DashboardPage() {
  const { profile, usage, ...data } = await getDashboardData();
  return (
    <OverviewView data={data} usage={usage} firstName={profile.full_name?.split(" ")[0]} />
  );
}
