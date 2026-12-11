# Vercel (web) + Supabase migrations

## What deploys where

| Surface | Host | Notes |
|---|---|---|
| `apps/web` (Next.js) | **Vercel** | Root Directory must be `apps/web` (self-contained via `vendor/`). |
| `apps/api` (NestJS) | **Not Vercel** | Keep on AWS / Compose / Fly per [`staging-deploy.md`](./staging-deploy.md). |

Canonical Vercel project name: **`bitajo`** (team `life-star`). If a duplicate like `bitajo-eudq` also tracks this repo, keep it only until `bitajo` is READY, then delete the duplicate to avoid double status checks.

## Project settings (dashboard)

1. Import `roosevelt-jpg/bitajo` (or open existing **bitajo**).
2. **Root Directory:** `apps/web` (required — building from repo root fails: no `app/` / `pages/` at root).
3. **Framework Preset:** Next.js. Leave Install / Build / Output empty unless you know you need overrides.
4. **Production Branch:** `main`.
5. Env (Production + Preview as needed) — paste from Supabase Dashboard (Settings → API / Database); do not invent values:
   - `DATABASE_URL` — Supabase Postgres connection string (pooler URI is fine for the web app).
   - `NEXT_PUBLIC_API_URL` — public Nest API origin when API is hosted.
   - Customer Auth (web): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
   - **`NEXT_PUBLIC_SITE_URL=https://bitajo.myflynai.com`** — required so confirm emails redirect to production `/auth/callback` (not localhost). See [`supabase-auth.md`](./supabase-auth.md).
   - Nest API (not Vercel): `SUPABASE_JWT_SECRET` **or** `SUPABASE_URL` / `SUPABASE_JWKS_URL`; keep `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` for dual-path until legacy JWT is retired. Optional `SUPABASE_SERVICE_ROLE_KEY` (server-only Admin API; not required for JWT verify).
   - Admin CMS stays `OPS_*` — not Supabase Auth.
   - `CRON_SECRET` — required for CMS scheduled publish (`POST /api/cms/cron/publish`). Set on **Production and Preview**; Vercel Cron sends it as `Authorization: Bearer …`. Route returns 503 if unset.
   - Do **not** re-prompt declined ops secrets (`OPS_*`, `PARTNERS_MODE`).

6. **Supabase Dashboard** (same project as the keys above) — **Authentication → URL Configuration**:
   - Site URL = `https://bitajo.myflynai.com` (never localhost-only for prod).
   - Redirect URLs include `https://bitajo.myflynai.com/**`, `/auth/callback`, and Vercel preview domains.
   - Email Templates + SMTP sender name **Bitajo** — steps in [`supabase-auth.md`](./supabase-auth.md).

After Auth schema lands, run `pnpm --filter @bitajo/db migrate:deploy` (includes `20261211120000_supabase_auth`) when `DATABASE_URL` is available.

## Fix `https://bitajo.vercel.app` (404 DEPLOYMENT_NOT_FOUND)

Agent cannot change project settings without a `VERCEL_TOKEN`. Do this in the dashboard:

1. Open [vercel.com/life-star/bitajo](https://vercel.com/life-star/bitajo) (sign in as the life-star owner).
2. **Settings → General → Root Directory** → Edit → enter `apps/web` → Save.
3. Same page: **Framework Preset** = Next.js. Clear **Install Command**, **Build Command**, and **Output Directory** overrides (use defaults).
4. **Settings → Domains**: confirm `bitajo.vercel.app` is assigned to this project (add it if missing).
5. Copy Production env from working **bitajo-eudq** if this project lacks `CRON_SECRET` / `DATABASE_URL` / Supabase / OPS keys (names only; paste values in UI).
6. **Deployments** → open latest Production → **⋯ → Redeploy** (use current Production env; branch `main`). Or **Deploy** → Production.
7. Wait for **Ready**, then `curl -sI https://bitajo.vercel.app` should be **200**.
8. Optional: once canonical `bitajo` is Ready, delete duplicate project **bitajo-eudq** to stop double GitHub statuses.

## Redeploy after Root Directory fix

Deployments → Redeploy latest `main`, or push any commit to `main` that changes `apps/web` (empty commits may be “Skipped - Not affected”).

## Prisma migrate deploy

Migrations live in `packages/db/prisma/migrations` (including `20261211090000_expansion_countries_assets` and `20261211120000_supabase_auth`). They do **not** auto-apply on Vercel connect.

From a machine that can reach Supabase (local or CI), with `DATABASE_URL` set to the same URL as Vercel Production:

```bash
cd packages/db   # or repo root
pnpm exec prisma migrate deploy
# monorepo helper:
pnpm --filter @bitajo/db migrate:deploy
```

Or pull env then migrate:

```bash
npx vercel link          # select life-star / bitajo
npx vercel env pull .env.production --environment=production
set -a && source .env.production && set +a
pnpm --filter @bitajo/db migrate:deploy
```

Confirm the deploy output lists applied migrations through `20261211120000_supabase_auth` with no pending rows (`prisma migrate status`).
