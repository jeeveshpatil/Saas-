# Security Policy

## Reporting a vulnerability

Please **do not open a public issue** for security problems.
Report them privately through GitHub: **Security → Report a vulnerability** on this repository
(GitHub private vulnerability reporting, available while the repository is public). If that
option isn't shown, contact the maintainer privately via their GitHub profile. Include steps to
reproduce and the impact you observed.

You can expect an acknowledgement within 3 business days.

## Scope

In scope: this application's code, the database migrations and RLS policies in `supabase/`,
and the Stripe/Supabase/Claude integrations as implemented here.

Out of scope: vulnerabilities in Supabase, Stripe, Anthropic or Vercel themselves (report those to
the vendor), and issues that need a compromised account or device.

## How security is handled

See the **Security** section of the [README](README.md) for the controls the code enforces,
the database attack tests (run in CI on every push), and the dashboard settings each
deployment must turn on.
