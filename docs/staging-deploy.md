# Staging deploy

## Target URLs

| Surface | URL |
|---|---|
| Web | `https://staging.sawamoney.com` (planned) / `http://<host>:3000` via compose |
| API | `https://api.staging.sawamoney.com` (planned) / `http://<host>:3001` via compose |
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
# PARTNERS_MODE=live (default). Rails stay unavailable until partner keys are added.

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
2. Set secrets (`JWT_*`, `DATABASE_URL`, partner keys from `docs/partners.md`, webhook secrets). `PARTNERS_MODE=live`.
3. Deploy Dockerfiles under `apps/api` and `apps/web`.
4. Expected Fly URLs (once created):  
   - `https://bitajo-staging.fly.dev`  
   - `https://bitajo-web-staging.fly.dev`

`PARTNERS_MODE=live` is the runtime default. Without Paystack / custodian / card keys, those rails fail closed.

## AWS staging (preferred hosting)

Hosting target is **AWS**. Use ECS Fargate task definitions under [`/workspace/deploy/aws/`](../deploy/aws/README.md):

- ALB + ACM TLS in front of `bitajo-staging-api` / `bitajo-staging-web`
- RDS Postgres in private subnets; Secrets Manager for `DATABASE_URL`, JWT, `OPS_STAFF_KEYS`
- Optional `OTEL_EXPORTER_OTLP_ENDPOINT` → ADOT / collector (`:4318`) — API boots Node SDK auto-instrumentation (HTTP/Nest/Prisma) via `node -r ./dist/instrumentation.js`
- Keep `PARTNERS_MODE=live`; inject partner secrets before customer traffic
- **CI/CD:** `.github/workflows/deploy-staging.yml` builds ECR images and deploys ECS when `AWS_ACCOUNT_ID` + `AWS_DEPLOY_ROLE_ARN` repo variables are set (OIDC)

Replace `ACCOUNT_ID` / `REGION` placeholders in the JSON skeletons before `aws ecs register-task-definition` (or let the workflow render them).

## Ops RBAC on staging

```bash
# Role map (preferred)
OPS_STAFF_KEYS=ADMIN:…,ANALYST:…,VIEWER:…

# Or legacy single key (treated as ADMIN)
OPS_API_KEY=…

# Or assign User.staffRole via POST /v1/ops/staff/role (ADMIN)
```

Send staff key as `x-ops-key` alongside the staff user's JWT.

## Checklist before calling staging “up”

- [ ] `PARTNERS_MODE=live` (default)
- [ ] JWT secrets rotated from `.env.example` placeholders
- [ ] `CORS_ORIGIN` matches the web origin
- [ ] Postgres migrated / pushed (`20261205120000_production_polish` includes `StaffRole`)
- [ ] `OPS_STAFF_KEYS` or `OPS_API_KEY` set outside local/dev
- [ ] `OTEL_EXPORTER_OTLP_ENDPOINT` set if collector is available
- [ ] `pnpm smoke:api` green
- [ ] Partner keys present on the API host (see `docs/partners.md`); missing keys fail closed

See also [`partners.md`](./partners.md) for enabling live adapters later.
