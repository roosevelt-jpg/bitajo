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
5. Env (Production + Preview as needed):
   - `DATABASE_URL` — Supabase/Postgres connection string (pooler URI is fine for the web app).
   - `NEXT_PUBLIC_API_URL` — public Nest API origin when API is hosted.
   - `CRON_SECRET` — required for CMS scheduled publish (`POST /api/cms/cron/publish`). Set on **Production and Preview**; Vercel Cron sends it as `Authorization: Bearer …`. Route returns 503 if unset.
   - Do **not** re-prompt declined ops secrets (`OPS_*`, `PARTNERS_MODE`).

## Redeploy after Root Directory fix

Deployments → Redeploy latest `main`, or push any commit to `main`.

## Prisma migrate deploy

Migrations live in `packages/db/prisma/migrations` (including `20261211090000_expansion_countries_assets`). They do **not** auto-apply on Vercel connect.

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

Confirm the deploy output lists applied migrations through `20261211090000_expansion_countries_assets` with no pending rows (`prisma migrate status`).
