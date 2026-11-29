# Setup checklist: getting Pulseboard live

Everything here needs **your** accounts, so it can't be automated from the repo.
Work top to bottom; each part takes 5–15 minutes. Tick the boxes as you go.

> 🔐 Never paste API keys into chat, issues or commits. They go only into `.env.local`
> on your machine and into Vercel's environment variables.

---

## Part 1: GitHub repository settings (5 min)

These need a repository admin clicking in **Settings**. API tools can't change them.

**First decide: public or private?**
Portfolio projects are usually **public**, and on public repos every security feature below is free.
The full history has been scanned and contains no secrets, so it's safe to publish.

- [ ] *(If going public)* **Settings → General → Danger Zone → Change visibility → Public**

Then, under **Settings → Advanced Security** (named *Code security* on some accounts):

| Setting | Public repo | Private repo (free plan) |
|---|---|---|
| Dependabot alerts → **Enable** | ✅ free | ✅ free |
| Dependabot security updates → **Enable** | ✅ free | ✅ free |
| Private vulnerability reporting → **Enable** | ✅ free | ❌ public only |
| Secret Protection (secret scanning) + **Push protection** → **Enable** | ✅ free | 💲 paid. The CI `gitleaks` job already covers this |
| Code scanning → CodeQL → **Set up → Default** | ✅ free | 💲 paid |

- [ ] Enable everything your plan allows from the table above.
- [ ] **Settings → Branches → Add branch protection rule** (or **Rules → Rulesets**), branch `main`:
  - [ ] *Require status checks to pass before merging*: search for and add all four:
        `Lint, typecheck, test, build, audit` · `Secret scan (gitleaks)` · `Database security rules (RLS)`
        and, if you enabled it, `CodeQL`
  - [ ] *Require branches to be up to date before merging*
  - [ ] *Do not allow force pushes* and *Do not allow deletions* (defaults)
  - Note: on **private** repos, branch protection needs GitHub Pro. It's free on public repos.

---

## Part 2: Supabase: database + auth (10 min)

- [ ] Create a free project at **supabase.com** (choose a strong database password and save it in a password manager).
- [ ] **SQL Editor → New query**: paste and run `supabase/migrations/20261127000000_init.sql`, then
      `supabase/migrations/20261127000100_security_hardening.sql`, **in that order**.
- [ ] **Database → Advisors → Security Advisor**: run it; expect no errors.
- [ ] **Project Settings → API Keys**: copy into `.env.local`:
  - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
  - Publishable key (`sb_publishable_…`) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  - Secret key (`sb_secret_…`) → `SUPABASE_SECRET_KEY` ⚠️ server-only, never prefix with `NEXT_PUBLIC_`
- [ ] **Authentication → URL Configuration**: Site URL `http://localhost:3000`;
      Redirect URLs: add `http://localhost:3000/auth/callback`

## Part 3: Stripe: payments (10 min, stay in **Test mode**). Optional

> **Optional.** Skip this whole part (and the Stripe steps in Part 6) to run free-only. Everything else works, and the upgrade buttons are hidden. You can add Stripe later.


- [ ] **Product catalog → Add product**: name `Pro`, recurring, **$19 / month**. Copy the **price ID** (`price_…`) → `STRIPE_PRO_PRICE_ID`
- [ ] **Developers → API keys**: Secret key (`sk_test_…`) → `STRIPE_SECRET_KEY`
- [ ] **Settings → Billing → Customer portal**: activate the test-mode link (allow cancelling + updating payment method).
- [ ] Install the Stripe CLI, run `stripe login`, then (keep this running while testing):
      `stripe listen --forward-to localhost:3000/api/stripe/webhook`
      and copy the printed `whsec_…` → `STRIPE_WEBHOOK_SECRET`

## Part 4: Anthropic: AI (3 min). Optional

> **Optional.** With no API key, the app uses a **free built-in keyword analyzer** that gives the same kind of results (sentiment, themes, quotes, actions), labelled "Basic analysis". Skip this part to run at $0, and add a key later for Claude's deeper analysis.

> A **Claude Pro/Max subscription doesn't include API usage**. The API is billed separately at console.anthropic.com.
> The app defaults to **Claude Haiku 5.5**, at about **$0.002 per analysis**, so a $5 credit lasts for well over 2,000 analyses.

- [ ] **console.anthropic.com → Settings → Billing**: add a small amount of credit (e.g. $5)
- [ ] **console.anthropic.com → API Keys → Create key** → `ANTHROPIC_API_KEY`
- [ ] *(Optional)* `ANTHROPIC_MODEL=claude-opus-5-5` for richer analysis (about $0.05–0.10 each)
- [ ] **Settings → Limits**: set a **monthly spend limit** (e.g. $20) as a hard safety net.

## Part 5: Run it locally and test end to end (15 min)

```bash
git clone https://github.com/jeeveshpatil/Saas-.git pulseboard
cd pulseboard
npm install
cp .env.example .env.local   # paste the values from Parts 2–4
npm run dev                  # http://localhost:3000
```

Test plan (each should work):
- [ ] Open `/demo`: dashboard renders with sample data.
- [ ] Sign up → you land on the dashboard (if email confirmation is on, click the link in the email first).
- [ ] **New analysis → Use sample data → Analyse**: a result page shows themes and actions within ~45 s.
- [ ] Sidebar usage shows `1 / 5`.
- [ ] **Billing → Upgrade to Pro**: pay with `4242 4242 4242 4242`, any future date, any CVC.
      Back on Billing, the plan shows **Pro** (refresh once if needed; the `stripe listen` terminal shows the events).
- [ ] **Manage billing** opens the Stripe portal; cancel the subscription → plan returns to Free.
- [ ] Log out → visiting `/dashboard` redirects to `/login`.

Something fails? Copy the **error message** (not your keys) from the browser or terminal and send it to me.

## Part 6: Deploy to Vercel (10 min)

- [ ] Click **Deploy with Vercel** in the README (or vercel.com → *Add New → Project* → import this repo).
- [ ] Add every variable from `.env.local`, but set `NEXT_PUBLIC_SITE_URL` to your Vercel URL,
      e.g. `https://pulseboard-yourname.vercel.app`. *(The billing buttons return 403 if this doesn't match the URL you open.)*
- [ ] **Stripe → Developers → Webhooks → Add endpoint**: `https://<your-url>/api/stripe/webhook`
      with events `checkout.session.completed`, `customer.subscription.created`,
      `customer.subscription.updated`, `customer.subscription.deleted`.
      Put its signing secret in Vercel as `STRIPE_WEBHOOK_SECRET` (it differs from the CLI one) → **Redeploy**.
- [ ] **Supabase → Authentication → URL Configuration**: set Site URL to your Vercel URL; add `https://<your-url>/auth/callback` to Redirect URLs.
- [ ] Repeat the Part 5 test plan on the live site.

## Part 7: Production hardening (10 min)

- [ ] **Supabase → Authentication → Sign In / Providers → Email**: **Confirm email ON**.
- [ ] *(Supabase Pro plan)* same page: **Prevent use of leaked passwords ON**.
- [ ] **CAPTCHA (Cloudflare Turnstile, free)**: do both halves, or sign-ups will fail:
  1. [ ] Cloudflare dashboard → **Turnstile → Add widget** for your domain → copy the **site key** and **secret key**.
  2. [ ] Vercel: add `NEXT_PUBLIC_TURNSTILE_SITE_KEY=<site key>` → **Redeploy** → check the widget appears on `/signup`.
  3. [ ] Only then: Supabase → **Authentication → Attack Protection → Enable CAPTCHA protection** → provider *Turnstile* → paste the **secret key**.
  - Want to try it locally first? Use Cloudflare's always-pass test keys: site key `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`.
- [ ] *(When you're ready to take real money)* switch Stripe to **Live mode**: create the Pro product/price again,
      new live secret key, new live webhook endpoint + secret. Update all four Stripe values in Vercel and redeploy.

## Part 8: Portfolio polish (5 min)

- [ ] Add your live URL near the top of `README.md` ("**Live:** https://…") and in the GitHub repo's *About* box.
- [ ] Pin the repo on your GitHub profile.
- [ ] Talking points for interviews: atomic quota enforcement in Postgres (advisory lock + append-only ledger),
      RLS attack tests in CI, order-independent signed Stripe webhooks, Claude structured outputs with refusal fallback.
