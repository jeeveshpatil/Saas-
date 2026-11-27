import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Check,
  CreditCard,
  ListChecks,
  LockKeyhole,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { ButtonLink, Card, Logo } from "@/components/ui";
import { PLANS } from "@/lib/plans";

const steps = [
  { icon: UserPlus, title: "Sign up", body: "Create an account in seconds with email and password." },
  { icon: LockKeyhole, title: "Auth", body: "Supabase Auth with row-level security — your data is yours only." },
  { icon: CreditCard, title: "Stripe payments", body: "Start free, upgrade to Pro with Stripe Checkout, manage in the portal." },
  { icon: BarChart3, title: "Dashboard", body: "Usage, sentiment trends and recurring themes at a glance." },
  { icon: Sparkles, title: "AI feature", body: "Claude turns raw feedback into themes, sentiment and next steps." },
];

const features = [
  {
    icon: Sparkles,
    title: "Themes, not noise",
    body: "Hundreds of tickets, reviews and NPS comments grouped into the handful of themes that actually matter — with verbatim quotes as evidence.",
  },
  {
    icon: BarChart3,
    title: "Sentiment you can track",
    body: "Every analysis gets a score from −1 to +1 and a per-entry breakdown, so you can see whether last sprint's fixes moved the needle.",
  },
  {
    icon: ListChecks,
    title: "Action items, prioritised",
    body: "Concrete recommendations ranked by impact, grounded in what customers said — ready to drop into your backlog.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b border-border/60 bg-bg/80 backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="Pulseboard home">
            <Logo />
          </Link>
          <div className="flex items-center gap-1 sm:gap-2">
            <a href="#pricing" className="hidden px-3 py-2 text-sm text-muted hover:text-fg sm:block">
              Pricing
            </a>
            <ButtonLink href="/login" variant="ghost">
              Log in
            </ButtonLink>
            <ButtonLink href="/signup">Get started</ButtonLink>
          </div>
        </nav>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 -top-40 mx-auto h-[480px] max-w-4xl rounded-full bg-accent/15 blur-3xl"
          />
          <div className="relative mx-auto max-w-6xl px-4 pt-20 pb-16 text-center sm:px-6 sm:pt-28">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted">
              <Sparkles className="size-3.5 text-accent" aria-hidden /> Powered by Claude
            </span>
            <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
              Know what your customers are telling you.
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-lg text-pretty text-muted">
              Paste support tickets, reviews or survey answers. Pulseboard finds the themes, measures
              sentiment and tells you what to fix next.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <ButtonLink href="/signup" className="h-11 px-6">
                Start free <ArrowRight className="size-4" aria-hidden />
              </ButtonLink>
              <ButtonLink href="/demo" variant="secondary" className="h-11 px-6">
                View live demo
              </ButtonLink>
            </div>
            <p className="mt-3 text-xs text-muted">
              {PLANS.free.analysesPerMonth} free analyses every month · no card required
            </p>

            <HeroPreview />
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="border-t border-border bg-surface/50">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <p className="text-sm font-semibold text-accent">How it works</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">From sign-up to insight</h2>
            <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {steps.map((step, i) => (
                <li key={step.title}>
                  <Card className="h-full p-5">
                    <div className="flex items-center justify-between">
                      <span className="grid size-9 place-items-center rounded-lg bg-accent-soft text-accent">
                        <step.icon className="size-4.5" aria-hidden />
                      </span>
                      <span className="font-mono text-xs text-muted">0{i + 1}</span>
                    </div>
                    <h3 className="mt-4 font-semibold">{step.title}</h3>
                    <p className="mt-1 text-sm text-muted">{step.body}</p>
                  </Card>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="grid gap-10 md:grid-cols-3">
            {features.map((f) => (
              <div key={f.title}>
                <f.icon className="size-6 text-accent" aria-hidden />
                <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-muted">{f.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="border-t border-border bg-surface/50">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="text-center">
              <p className="text-sm font-semibold text-accent">Pricing</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight">Simple, usage-based plans</h2>
            </div>
            <div className="mx-auto mt-10 grid max-w-3xl gap-6 md:grid-cols-2">
              {Object.values(PLANS).map((plan) => {
                const featured = plan.id === "pro";
                return (
                  <Card
                    key={plan.id}
                    className={featured ? "relative p-6 ring-2 ring-accent" : "p-6"}
                  >
                    {featured && (
                      <span className="absolute -top-3 left-6 rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-fg">
                        Most popular
                      </span>
                    )}
                    <h3 className="font-semibold">{plan.name}</h3>
                    <p className="mt-3">
                      <span className="text-4xl font-semibold tracking-tight">
                        ${plan.priceMonthly}
                      </span>
                      <span className="text-muted"> / month</span>
                    </p>
                    <ul className="mt-6 space-y-2.5 text-sm">
                      {plan.features.map((feature) => (
                        <li key={feature} className="flex gap-2">
                          <Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                          {feature}
                        </li>
                      ))}
                    </ul>
                    <ButtonLink
                      href="/signup"
                      variant={featured ? "primary" : "secondary"}
                      className="mt-8 w-full"
                    >
                      {featured ? "Start with Pro" : "Start free"}
                    </ButtonLink>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-muted sm:flex-row sm:px-6">
          <Logo className="text-fg" />
          <p>Built with Next.js, Supabase, Stripe & Claude.</p>
        </div>
      </footer>
    </div>
  );
}

/** Static product preview — illustrative, not live data. */
function HeroPreview() {
  const themes = [
    { name: "Slow onboarding", mentions: 18, tone: "neg" },
    { name: "Love the new editor", mentions: 14, tone: "pos" },
    { name: "Pricing confusion", mentions: 9, tone: "neg" },
    { name: "Fast support replies", mentions: 7, tone: "pos" },
  ] as const;
  const max = themes[0].mentions;

  return (
    <div className="mx-auto mt-14 max-w-4xl text-left" aria-hidden>
      <Card className="overflow-hidden shadow-2xl shadow-accent/10">
        <div className="flex items-center gap-1.5 border-b border-border bg-surface-2 px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-border" />
          <span className="size-2.5 rounded-full bg-border" />
          <span className="size-2.5 rounded-full bg-border" />
          <span className="ml-3 text-xs text-muted">Q3 support tickets · 48 entries</span>
        </div>
        <div className="grid gap-6 p-5 sm:grid-cols-[1fr_1.4fr] sm:p-6">
          <div>
            <p className="text-xs font-medium text-muted">Overall sentiment</p>
            <p className="mt-1 text-4xl font-semibold tracking-tight">+0.18</p>
            <div className="mt-4 flex h-2 gap-0.5 overflow-hidden rounded-full">
              <span className="bg-pos" style={{ width: "46%" }} />
              <span className="bg-neu" style={{ width: "21%" }} />
              <span className="bg-neg" style={{ width: "33%" }} />
            </div>
            <div className="mt-2 flex justify-between text-xs text-muted">
              <span>22 positive</span>
              <span>10 neutral</span>
              <span>16 negative</span>
            </div>
            <p className="mt-6 text-sm text-muted">
              Customers love the new editor, but onboarding friction and unclear pricing tiers are
              driving most negative tickets.
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted">Top themes</p>
            <ul className="mt-3 space-y-3">
              {themes.map((t) => (
                <li key={t.name}>
                  <div className="flex justify-between text-sm">
                    <span>{t.name}</span>
                    <span className="text-muted tabular-nums">{t.mentions}</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-surface-2">
                    <div
                      className={t.tone === "pos" ? "h-full rounded-full bg-pos" : "h-full rounded-full bg-neg"}
                      style={{ width: `${(t.mentions / max) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
}
