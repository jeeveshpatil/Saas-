import { ButtonLink, Card } from "@/components/ui";

export default function DashboardNotFound() {
  return (
    <Card className="mx-auto max-w-md px-6 py-14 text-center">
      <h1 className="text-lg font-semibold">Analysis not found</h1>
      <p className="mt-1 text-sm text-muted">It may have been deleted, or it belongs to another account.</p>
      <ButtonLink href="/dashboard/history" variant="secondary" className="mt-6">
        Back to history
      </ButtonLink>
    </Card>
  );
}
