# Pulseboard — AI-powered SaaS dashboard

Paste customer feedback (support tickets, reviews, NPS comments). Pulseboard uses **Claude** to group it into themes, score sentiment, and recommend prioritised action items. It's a complete SaaS: auth, a usage-metered free tier, Stripe subscriptions, and a dashboard with trend charts.

[![CI](https://github.com/jeeveshpatil/Saas-/actions/workflows/ci.yml/badge.svg)](https://github.com/jeeveshpatil/Saas-/actions/workflows/ci.yml)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fjeeveshpatil%2FSaas-&project-name=pulseboard&env=NEXT_PUBLIC_SITE_URL,NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,SUPABASE_SECRET_KEY,STRIPE_SECRET_KEY,STRIPE_WEBHOOK_SECRET,STRIPE_PRO_PRICE_ID,ANTHROPIC_API_KEY&envDescription=Supabase%2C%20Stripe%20and%20Anthropic%20keys.%20See%20.env.example%20and%20docs%2FSETUP_CHECKLIST.md&envLink=https%3A%2F%2Fgithub.com%2Fjeeveshpatil%2FSaas-%2Fblob%2Fmain%2Fdocs%2FSETUP_CHECKLIST.md)

![Pulseboard dashboard](docs/screenshots/dashboard.png)

<details>
<summary>More screenshots: analysis detail, dark mode, mobile, landing page</summary>

| Analysis detail | Dark mode |
|---|---|
| ![Analysis](docs/screenshots/analysis.png) | ![Dark mode](docs/screenshots/dashboard-dark.png) |

| Mobile | Landing page |
|---|---|
| ![Mobile](docs/screenshots/mobile.png) | ![Landing](docs/screenshots/landing.png) |

</details>

> **Getting it live?** Follow [`docs/SETUP_CHECKLIST.md`](docs/SETUP_CHECKLIST.md): every account, key and setting, in order.

**Stack:** Next.js 16 (App Router, Cache Components) · TypeScript · Supabase (Auth + Postgres + RLS) · Stripe (Checkout, Billing Portal, webhooks) · Claude API (structured outputs) · Tailwind CSS v4 · Vercel

> Try the UI without any setup: run the app and open **`/demo`**, which shows the real dashboard components with sample data.

## Features

| | |
|---|---|
| **Auth** | Email/password sign-up & login with Supabase Auth, email confirmation callback, session refresh in `proxy.ts`, protected `/dashboard/*` routes |
| **Payments** *(optional)* | Free plan (5 analyses/mo) → Pro ($19/mo, 200 analyses/mo) via Stripe Checkout; Billing Portal for card changes and cancellation; webhook syncs subscription state to Postgres. Leave the Stripe keys empty to run free-only. |
| **Dashboard** | KPI tiles, sentiment-over-time chart, recurring themes across analyses, sentiment mix, history, per-plan usage meter |
| **AI feature** | Claude with Zod-validated **structured outputs** (or, with no API key, a free built-in keyword analyzer that returns the same shape, clearly labelled): summary, sentiment score + per-entry breakdown, themes with verbatim quotes, prioritised action items. Defaults to **Claude Haiku 5.5** (about $0.002 per analysis); set `ANTHROPIC_MODEL=claude-opus-5-5` for the richest results, which also turns on the server-side refusal fallback. |
| **Security** | Row-level security plus least-privilege grants on every table; plan/billing columns and the usage ledger are server-write-only; quota claimed atomically in Postgres before any AI call; signed, order-independent Stripe webhooks; CSRF origin checks; open-redirect-safe auth redirects; security headers. See [Security](#security). |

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
1. Create a project. In **SQL Editor**, run both files in `supabase/migrations/`, in filename order. If you use the CLI, run `supabase link && supabase db push` instead.
2. **Project Settings → API Keys:** copy the project URL into `NEXT_PUBLIC_SUPABASE_URL`, the publishable key into `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and the secret key into `SUPABASE_SECRET_KEY`.
3. **Authentication → URL Configuration:** set Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` (plus your production URL later) to the Redirect URLs.
4. (Optional, for faster local testing only) Turn off **Confirm email** under Authentication → Providers → Email. Sign-up then logs you straight in. **Turn it back on before going live.**

### 2. Stripe (optional)
Skip this section to run free-only: the app works without Stripe, and the upgrade buttons are hidden.

1. In test mode, create a product named **Pro** with a recurring monthly price of $19. Copy the price ID into `STRIPE_PRO_PRICE_ID`.
2. Copy the secret key into `STRIPE_SECRET_KEY`.
3. Enable the **Customer portal** (Settings → Billing → Customer portal).
4. Forward webhooks locally:
   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```
   Copy the printed `whsec_...` into `STRIPE_WEBHOOK_SECRET`.

### 3. Claude (optional)
Without a key, the app uses its free built-in keyword analyzer, so you can run everything at $0. To use Claude, set `ANTHROPIC_API_KEY`. API usage is billed separately from a Claude Pro or Max subscription, so add some credit and a spend limit at console.anthropic.com. `ANTHROPIC_MODEL` is optional and defaults to `claude-haiku-5-5`.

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
2. Add every variable from `.env.example`. Set `NEXT_PUBLIC_SITE_URL` to your exact production URL (for example `https://pulseboard.app`). The CSRF origin check and all auth redirects use it, so on preview deployments the billing buttons return 403 unless you set it per environment.
3. In Stripe, add a webhook endpoint `https://<your-domain>/api/stripe/webhook` for these events: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`. Put its signing secret in `STRIPE_WEBHOOK_SECRET`.
4. In Supabase Auth URL Configuration, add your production Site URL and its `/auth/callback` redirect.

`/api/analyze` sets `maxDuration = 120`, because large batches can take a while.

## Security

### What the code enforces
- **Data isolation:** row-level security on every table, plus least-privilege grants. Supabase's defaults would otherwise give every signed-in user `TRUNCATE`, which RLS doesn't cover. Users can read only their own rows and can't change their plan, Stripe IDs or usage.
- **AI cost abuse:** each analysis first claims a usage slot through `claim_usage_slot()`. That Postgres function takes a per-user lock and counts an append-only usage ledger, so parallel requests can't exceed the quota and deleting analyses doesn't give quota back. Slots are refunded only when the model never produced billable output. Request bodies are size-capped before parsing.
- **Payments:** webhook signatures are verified. Each event re-fetches the subscription from Stripe, so duplicate or out-of-order events can't flip a plan. Users are matched by the Stripe customer ID the server stored, and a subscription is never attached to another user's account. Checkout refuses to start if a live subscription already exists.
- **Secrets:** server secrets live in `env-server.ts` behind `server-only`, so a client import fails the build. The browser only gets the Supabase publishable key.
- **Web:** origin checks on cookie-authenticated POST routes, redirect targets parsed with the WHATWG URL parser (this blocks tricks like `/\evil.com`), redirects built from `NEXT_PUBLIC_SITE_URL` rather than the request's Host header, upstream errors kept out of API responses, and CSP / `X-Frame-Options` / HSTS / `nosniff` headers. React escapes all model output.

### Testing the database rules
These tests also run in GitHub Actions on every push and pull request (`.github/workflows/ci.yml`), together with lint, typecheck, unit tests, the build, `npm audit`, a client-bundle secret scan, and a full-history credential scan with gitleaks. Dependabot opens weekly dependency updates, and `SECURITY.md` explains how to report a vulnerability privately.

`supabase/tests/rls_test.sql` signs in as one user and tries to read and change another user's data, upgrade itself to Pro, write or delete usage, call the quota function, and `TRUNCATE`. It also checks what anonymous visitors can reach. To run it against a scratch Postgres 15+ database:
```bash
createdb pulseboard_test
psql -d pulseboard_test -f supabase/tests/supabase_stub.sql
for f in supabase/migrations/*.sql; do psql -d pulseboard_test -f "$f"; done
psql -d pulseboard_test -f supabase/tests/rls_test.sql   # every line should say PASS
```

### Settings you need to turn on (code can't enforce these)
- [ ] **Supabase Auth:** turn email confirmation back on. On the Pro plan, also enable **leaked password protection**.
- [ ] **CAPTCHA (Cloudflare Turnstile):** set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and redeploy first, then enable CAPTCHA in Supabase → Authentication → Attack Protection with the Turnstile secret key. Login runs through a Server Action, so Supabase's per-IP rate limits see your server's IP rather than the attacker's; CAPTCHA closes that gap. Enabling it in Supabase *before* the site key is set breaks sign-up and login. The full steps are in [`docs/SETUP_CHECKLIST.md`](docs/SETUP_CHECKLIST.md#part-7-production-hardening-10-min).
- [ ] **Supabase:** run Security Advisor (Database → Advisors) after applying the migrations.
- [ ] **GitHub:** turn on Dependabot alerts, secret scanning and push protection, CodeQL and branch protection for `main`. The plan-by-plan table is in the checklist.
- [ ] **Anthropic Console:** set a monthly **spend limit** on the API key as a backstop.
- [ ] **Stripe:** subscribe the webhook only to the four events listed above. Optionally use a restricted API key limited to Customers, Checkout Sessions, Subscriptions and Billing Portal.
- [ ] Never commit `.env.local`. `.gitignore` already excludes every `.env*` file except `.env.example`.

## Notes & next steps
- Ideas: CSV upload, Google/GitHub OAuth, team workspaces, streaming the analysis as it's generated, and scheduled imports from Intercom or Zendesk.
