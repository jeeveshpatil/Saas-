import { Suspense } from "react";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { Badge, ButtonLink, Logo } from "@/components/ui";
import { DashboardNav, NavList } from "@/components/dashboard-nav";
import { UsageMeter } from "@/components/usage-meter";
import { getSession } from "@/lib/data";
import { billingEnabled } from "@/lib/env-server";

// The shell (logo, nav) prerenders; anything that reads the session streams in behind Suspense.
export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col lg:flex-row">
      <aside className="border-b border-border px-4 py-4 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-b-0 lg:py-6">
        <div className="flex items-center justify-between lg:block">
          <Link href="/dashboard" aria-label="Dashboard home">
            <Logo />
          </Link>
          <form action="/auth/signout" method="post" className="lg:hidden">
            <SignOutButton />
          </form>
        </div>
        <div className="mt-4 lg:mt-8">
          <Suspense fallback={<NavList pathname="" />}>
            <DashboardNav />
          </Suspense>
        </div>
        <div className="mt-auto hidden lg:block">
          <Suspense fallback={<div className="h-44 animate-pulse rounded-xl bg-surface-2" />}>
            <AccountPanel />
          </Suspense>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:py-10">{children}</main>
    </div>
  );
}

async function AccountPanel() {
  const { profile, plan, usage } = await getSession();
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-surface p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-medium text-muted">Plan</span>
          <Badge tone={plan.id === "pro" ? "accent" : "neutral"}>{plan.name}</Badge>
        </div>
        <UsageMeter usage={usage} compact />
        {plan.id === "free" && billingEnabled() && (
          <ButtonLink href="/dashboard/billing" className="mt-4 w-full py-1.5 text-xs">
            Upgrade to Pro
          </ButtonLink>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{profile.full_name || profile.email}</p>
          {profile.full_name && <p className="truncate text-xs text-muted">{profile.email}</p>}
        </div>
        <form action="/auth/signout" method="post">
          <SignOutButton />
        </form>
      </div>
    </div>
  );
}

function SignOutButton() {
  return (
    <button className="rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-fg" aria-label="Sign out" title="Sign out">
      <LogOut className="size-4" />
    </button>
  );
}
