# SharkBot Alerts — subscriber site

Separate from the Sharkbot bot repo on purpose: this handles signup, Stripe
billing, auth and the gated subscriber dashboard. It never duplicates trading
logic — the dashboard reads data from the existing Sharkbot bot's member API
(`SHARKBOT_API_BASE`), the same data its own member dashboard already serves.

## Stack

- Next.js (App Router) + TypeScript
- Postgres (`pg`) for subscriber accounts — one `subscribers` table, see `sql/schema.sql`
- Stripe Checkout (subscriptions, 7-day trial) + webhook for status sync
- Cookie-based session auth (JWT via `jose`), passwords hashed with `bcryptjs`

## Local setup

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in real values (see below)
3. Create the `subscribers` table: `psql $DATABASE_URL -f sql/schema.sql`
4. `npm run dev` — runs at http://localhost:3000

## Getting the env values

- **`DATABASE_URL`** — add a Postgres plugin to this project in Railway; it
  injects this automatically. For local dev, point it at any Postgres you have
  (or a free one from Railway/Supabase/Neon).
- **`STRIPE_SECRET_KEY`**, **`STRIPE_PUBLISHABLE_KEY`** — Stripe dashboard →
  Developers → API keys (test mode first).
- **`STRIPE_PRICE_ID`** — the $49/month recurring Price you created under
  Product catalog.
- **`STRIPE_WEBHOOK_SECRET`** — after deploying, Stripe dashboard → Developers
  → Webhooks → Add endpoint → point it at `https://<your-domain>/api/stripe/webhook`,
  subscribe to `checkout.session.completed`, `customer.subscription.updated`,
  `customer.subscription.deleted`. Stripe gives you the signing secret then.
- **`SESSION_SECRET`** — any long random string:
  `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- **`SHARKBOT_API_BASE`** — the live Sharkbot bot's Railway URL. Confirm the
  exact member-feed route/shape in `lib/sharkbot.ts` against the bot's
  `worker/index.ts` before relying on it.
- **`SITE_URL`** — `http://localhost:3000` locally, your real domain in
  production (used for Stripe redirect URLs).

## Deploying

1. Push this repo to GitHub.
2. New Railway project → deploy from this repo → add a Postgres plugin →
   Railway wires `DATABASE_URL` in automatically.
3. Add the rest of the env vars above in Railway's Variables tab.
4. Point `sharkbotalerts.com` at the Railway service (CNAME via Namecheap,
   same pattern as the other sites), then set `SITE_URL` to the real domain
   and re-deploy.
5. Add the Stripe webhook endpoint (above) once the real domain is live.
6. Flip Stripe to live mode, swap the `sk_live_...` / `pk_live_...` keys and
   live price ID in, create a new live-mode webhook endpoint.

## What's still a placeholder

- `app/page.tsx` is a bare landing stub — the real marketing copy currently
  lives in the Claude Design artifact; port it here (or keep that as the
  public marketing page and have this root route redirect to `/login`).
- `app/dashboard/page.tsx` renders the raw JSON feed — swap in the real
  alert cards / candlestick chart / win-rate history UI once the feed's
  exact shape is confirmed.
- No password-reset flow yet.
"# sharkbot-alerts-site" 
