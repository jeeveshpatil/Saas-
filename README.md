# Pulseboard — AI-powered SaaS dashboard

Paste customer feedback (support tickets, reviews, NPS comments). Pulseboard uses **Claude** to group it into themes, score sentiment, and recommend prioritised action items. It's a complete SaaS: auth, a usage-metered free tier, Stripe subscriptions, and a dashboard with trend charts.

**Stack:** Next.js 16 (App Router, Cache Components) · TypeScript · Supabase (Auth + Postgres + RLS) · Stripe (Checkout, Billing Portal, webhooks) · Claude API (structured outputs) · Tailwind CSS v4 · Vercel

> Try the UI without any setup: run the app and open **`/demo`**, which shows the real dashboard components with sample data.

## Features

| | |
|---|---|
| **Auth** | Email/password sign-up & login with Supabase Auth, email confirmation callback, session refresh in `proxy.ts`, protected `/dashboard/*` routes |
| **Payments** | Free plan (5 analyses/mo) → Pro ($19/mo, 200 analyses/mo) via Stripe Checkout; Billing Portal for card changes and cancellation; webhook syncs subscription state to Postgres |
| **Dashboard** | KPI tiles, sentiment-over-time chart, recurring themes across analyses, sentiment mix, history, per-plan usage meter |
| **AI feature** | `claude-opus-5-5` with Zod-validated **structured outputs**: summary, sentiment score + per-entry breakdown, themes with verbatim quotes, prioritised action items. Server-side refusal fallback enabled. |
| **Security** | Row-level security on every table; clients can only *read* their data (and delete analyses). Plan/billing columns are writable only by the server. Quota enforced server-side before any AI call. |

## Architecture

```
src/
  proxy.ts                     # Next 16 "middleware": refreshes Supabase session, guards /dashboard
  app/
    page.tsx                   # Landing page + pricing
    (auth)/login, signup       # Server Actions for auth
    auth/callback, signout     # Email-link exchange, sign out
    dashboard/                 # Overview, New analysis, History, Analysis detail, Billing
    demo/                      # Public demo with sample data
    api/analyze                # Auth → quota check → Claude → save
    api/stripe/checkout|portal # Redirect to Stripe-hosted pages
    api/stripe/webhook         # Signature-verified Stripe → Supabase sync
  lib/
    ai/schema.ts, analyze.ts   # Zod schema + Claude call
    plans.ts                   # Pure plan/quota logic (unit tested)
    supabase/{server,client,admin,proxy}.ts
supabase/migrations/           # Schema, RLS policies, new-user trigger
```

**Request flow for an analysis:** `POST /api/analyze` → verify user (`auth.getUser`) → read plan and count this month's analyses under RLS → reject if the quota is used up or the input is too large → call Claude with a JSON schema → normalise the result → insert with the service-role client → the client redirects to `/dashboard/analyses/:id`.

## Local setup

**Prerequisites:** Node ≥ 22.18, a [Supabase](https://supabase.com) project, a [Stripe](https://stripe.com) account (test mode), and an [Anthropic API key](https://console.anthropic.com).

```bash
npm install
cp .env.example .env.local   # then fill in the values below
```

### 1. Supabase
1. Create a project. In **SQL Editor**, run `supabase/migrations/20261127000000_init.sql`. If you use the CLI, run `supabase link && supabase db push` instead.
2. **Project Settings → API Keys:** copy the project URL into `NEXT_PUBLIC_SUPABASE_URL`, the publishable key into `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and the secret key into `SUPABASE_SECRET_KEY`.
3. **Authentication → URL Configuration:** set Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` (plus your production URL later) to the Redirect URLs.
4. (Optional, for faster local testing) Turn off **Confirm email** under Authentication → Providers → Email. Sign-up then logs you straight in.

### 2. Stripe
1. In test mode, create a product named **Pro** with a recurring monthly price of $19. Copy the price ID into `STRIPE_PRO_PRICE_ID`.
2. Copy the secret key into `STRIPE_SECRET_KEY`.
3. Enable the **Customer portal** (Settings → Billing → Customer portal).
4. Forward webhooks locally:
   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```
   Copy the printed `whsec_...` into `STRIPE_WEBHOOK_SECRET`.

### 3. Claude
Set `ANTHROPIC_API_KEY`.

### 4. Run it
```bash
npm run dev        # http://localhost:3000
npm test           # unit tests for plan/quota logic
npm run lint
npm run typecheck
```
To test payments, use card `4242 4242 4242 4242` with any future date and any CVC.

## Deploy to Vercel
1. Push to GitHub and import the repo in Vercel.
2. Add every variable from `.env.example`, setting `NEXT_PUBLIC_SITE_URL` to your production URL.
3. In Stripe, add a webhook endpoint `https://<your-domain>/api/stripe/webhook` for these events: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`. Put its signing secret in `STRIPE_WEBHOOK_SECRET`.
4. In Supabase Auth URL Configuration, add your production Site URL and its `/auth/callback` redirect.

`/api/analyze` sets `maxDuration = 120`, because large batches can take a while.

## Notes & next steps
- The quota check and the insert aren't atomic. Two simultaneous requests at the very end of a quota could both succeed. To close that gap, move the check and the insert into a Postgres function (for example, with a usage counter row and `select … for update`).
- Ideas: CSV upload, Google/GitHub OAuth, team workspaces, streaming the analysis as it's generated, and scheduled imports from Intercom or Zendesk.
