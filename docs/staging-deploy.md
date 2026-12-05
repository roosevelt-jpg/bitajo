# Staging deploy

## Target URLs

| Surface | URL |
|---|---|
| Web | `https://staging.bitajo.app` (planned) / `http://<host>:3000` via compose |
| API | `https://api.staging.bitajo.app` (planned) / `http://<host>:3001` via compose |
| Health | `GET /v1/health` on the API host |
| Ops | `http://<web>/ops` |

Until DNS + TLS are wired, use the compose ports on a staging VM and set:

```bash
STAGING_WEB_URL=http://<host>:3000
STAGING_API_URL=http://<host>:3001
```

## Compose (shipped)

```bash
cp .env.example .env.staging
# Edit JWT secrets, CORS_ORIGIN / STAGING_* URLs
# Leave PARTNERS_MODE=mock until partner keys are added

docker compose \
  -f docker-compose.yml \
  -f docker-compose.staging.yml \
  --env-file .env.staging \
  up --build -d

pnpm db:push   # or run migrate inside the api container
pnpm smoke:api # API_BASE=http://<host>:3001
```

Staging compose uses separate volume names and host ports `5433` / `6380` so it can sit beside a local dev stack.

## Fly.io

`flyctl` is **blocked** on the Windows agent host (Application Control). When a Linux runner with Fly is available:

1. `fly apps create bitajo-staging` (API) + `bitajo-web-staging` (web) if not created.
2. Set secrets (`JWT_*`, `DATABASE_URL`, `PARTNERS_MODE=mock`, webhook secrets).
3. Deploy Dockerfiles under `apps/api` and `apps/web`.
4. Expected Fly URLs (once created):  
   - `https://bitajo-staging.fly.dev`  
   - `https://bitajo-web-staging.fly.dev`

Do **not** set `PARTNERS_MODE=live` on Fly until Paystack / custodian / card keys are in Fly secrets.

## Checklist before calling staging “up”

- [ ] `PARTNERS_MODE=mock` (default)
- [ ] JWT secrets rotated from `.env.example` placeholders
- [ ] `CORS_ORIGIN` matches the web origin
- [ ] Postgres migrated / pushed
- [ ] `pnpm smoke:api` green
- [ ] Partner keys absent (or present but unused under mock)

See also [`partners.md`](./partners.md) for enabling live adapters later.
