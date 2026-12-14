# Vercel (web) + database migrations

## What deploys where

| Surface | Host | Notes |
|---|---|---|
| `apps/web` (Next.js) | **Vercel** | Root Directory must be `apps/web` (self-contained via `vendor/`). |
| `apps/api` (NestJS) | **Not Vercel** | Keep on AWS / Compose / Fly per [`staging-deploy.md`](./staging-deploy.md). |

Canonical Vercel project name: **`bitajo`** (team `life-star`). The public product name is **Sawa** and the canonical host is **https://sawamoney.com**. If a duplicate like `bitajo-eudq` also tracks this repo, keep it only until the production project is READY, then delete the duplicate to avoid double status checks.

## Project settings (dashboard)

1. Import `roosevelt-jpg/bitajo` (or open existing **bitajo**).
2. **Root Directory:** `apps/web` (required — building from repo root fails: no `app/` / `pages/` at root).
3. **Framework Preset:** Next.js. Leave Install / Build / Output empty unless you know you need overrides.
4. **Production Branch:** `main`.
5. Env (Production + Preview as needed) — paste from Firebase Console / Postgres; do not invent values. See [`firebase-auth.md`](./firebase-auth.md).
   - `DATABASE_URL` — Postgres connection string (pooler URI is fine for the web app).
   - `NEXT_PUBLIC_API_URL` — public Nest API origin when API is hosted.
   - Customer Auth (web, public): `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`. Optional: `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID`.
   - **`NEXT_PUBLIC_SITE_URL=https://sawamoney.com`** — production origin for email-action continue URLs.
   - Nest API (not Vercel): `FIREBASE_PROJECT_ID` required; `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY` preferred. Keep `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` for remaining wallet JWTs.
   - Admin CMS stays `OPS_*` — not Firebase Auth.
   - Do **not** put the Firebase Admin SDK JSON or private key in Vercel `NEXT_PUBLIC_*` vars.
   - `CRON_SECRET` — required for CMS scheduled publish (`POST /api/cms/cron/publish`). Set on **Production and Preview**; Vercel Cron sends it as `Authorization: Bearer …`. Route returns 503 if unset.
   - Do **not** re-prompt declined ops secrets (`OPS_*`, `PARTNERS_MODE`).

6. **Firebase Console** — enable Email/Password; add authorized domains (`sawamoney.com`, Vercel previews). Templates sender name **Sawa**. Details in [`firebase-auth.md`](./firebase-auth.md).

After Auth schema lands, run `pnpm --filter @bitajo/db migrate:deploy` (includes `20261211120000_supabase_auth` and `20261214150000_firebase_auth`) when `DATABASE_URL` is available.

## Fix `https://bitajo.vercel.app` (404 DEPLOYMENT_NOT_FOUND)

Agent cannot change project settings without a `VERCEL_TOKEN`. Do this in the dashboard:

1. Open [vercel.com/life-star/bitajo](https://vercel.com/life-star/bitajo) (sign in as the life-star owner).
2. **Settings → General → Root Directory** → Edit → enter `apps/web` → Save.
3. Same page: **Framework Preset** = Next.js. Clear **Install Command**, **Build Command**, and **Output Directory** overrides (use defaults).
4. **Settings → Domains**: confirm `bitajo.vercel.app` is assigned to this project (add it if missing).
5. Copy Production env from working **bitajo-eudq** if this project lacks `CRON_SECRET` / `DATABASE_URL` / Firebase public / OPS keys (names only; paste values in UI).
6. **Deployments** → open latest Production → **⋯ → Redeploy** (use current Production env; branch `main`). Or **Deploy** → Production.
7. Wait for **Ready**, then `curl -sI https://bitajo.vercel.app` should be **200**.
8. Optional: once the production project is Ready, delete duplicate project **bitajo-eudq** to stop double GitHub statuses.

## `sawamoney.com`

The public product host is `https://sawamoney.com`. The domain is already attached on Vercel. Code rewrites previous public hosts (`bitajo.myflynai.com`, `bitajo.app`, `bitajo.vercel.app`) to this origin for canonical URLs and auth redirects.

Remaining dashboard steps if they are not already done:

1. Confirm **Settings → Domains** lists `sawamoney.com` and `www.sawamoney.com` as Valid, with TLS issued.
2. Cloudflare DNS for the zone: apex needs the A / ALIAS record Vercel shows. `www` is a CNAME to the Vercel DNS target. Apex has no address until that record exists.
3. Set Production env **`NEXT_PUBLIC_SITE_URL=https://sawamoney.com`** (and `SITE_URL` if used). Redeploy after changing env.
4. Firebase Console authorized domains include `sawamoney.com` and `www.sawamoney.com`. Email-action continue URLs use `https://sawamoney.com/auth/callback`.
5. Firebase email templates sender name **Sawa**.

Confirm-email links follow `NEXT_PUBLIC_SITE_URL`. Previous public hosts stay rewritten to `https://sawamoney.com` even if that env is still the old value.

## Redeploy after Root Directory fix

Deployments → Redeploy latest `main`, or push any commit to `main` that changes `apps/web` (empty commits may be “Skipped - Not affected”).

## Prisma migrate deploy

Migrations live in `packages/db/prisma/migrations` (including `20261211090000_expansion_countries_assets`, `20261211120000_supabase_auth`, and `20261214150000_firebase_auth`). They do **not** auto-apply on Vercel connect.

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

Confirm the deploy output lists applied migrations through `20261214150000_firebase_auth` with no pending rows (`prisma migrate status`).
