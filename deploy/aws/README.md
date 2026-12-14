# Bitajo AWS staging (hardening notes)

Target: **ECS Fargate** behind an **ALB** (HTTPS), Postgres on **RDS**, secrets in **Secrets Manager**, logs in **CloudWatch**, optional OTLP to ADOT/collector.

## Layout

| Piece | Notes |
|---|---|
| `ecs-task-api.json` | API task def skeleton — replace `ACCOUNT_ID` / `REGION` |
| `ecs-task-web.json` | Web task def skeleton |
| Security groups | ALB `:443` public; tasks only from ALB SG; RDS only from API SG |
| Secrets | Never bake JWT / DB / ops keys into images |

## Hardening checklist

1. **TLS** — ACM cert on ALB; redirect HTTP→HTTPS; HSTS at edge.
2. **Secrets** — rotate `JWT_*`, `OPS_STAFF_KEYS`, webhook secrets via Secrets Manager; task role `GetSecretValue` scoped to `bitajo/staging/*`.
3. **Network** — private subnets for tasks + RDS; public subnets only for ALB/NAT.
4. **IAM** — execution role for ECR pull + secrets; task role least-privilege (no `*` on S3/KMS until needed).
5. **PARTNERS_MODE=live**. Inject Paystack/custodian/Reloadly/Lithic/Youverify/FX/Flutterwave/USD keys in Secrets Manager; missing keys fail closed.
6. **OTEL** — set `OTEL_EXPORTER_OTLP_ENDPOINT` to ADOT sidecar or Amazon Managed Prometheus / X-Ray collector (`:4318` HTTP).
7. **Health** — ALB target group uses `GET /v1/health` (API) and `/` (web).
8. **Migrations** — run `prisma migrate deploy` as a one-off ECS task before rolling API.
9. **Backups** — RDS automated backups ≥7 days; point-in-time recovery on.
10. **WAF** — optional AWS WAF on ALB for auth/login rate rules.

## GitHub Actions → ECS

Workflow: [`.github/workflows/deploy-staging.yml`](../../.github/workflows/deploy-staging.yml)

1. Runs typecheck + API tests (ci-gate).
2. If repo variables `AWS_ACCOUNT_ID` + `AWS_DEPLOY_ROLE_ARN` are set, assumes the OIDC role, builds/pushes ECR images (`bitajo-api`, `bitajo-web`), renders task defs via `render-task-defs.py`, and deploys ECS services on cluster `bitajo-staging`.
3. If those vars are empty, deploy is skipped with a notice (CI still green for forks).

Also set optional vars: `AWS_REGION` (default `eu-west-1`), `STAGING_API_URL` (baked into the web image).

OIDC trust policy example: [`oidc-trust-policy.example.json`](./oidc-trust-policy.example.json).

```bash
python3 deploy/aws/render-task-defs.py \
  --account 123456789012 \
  --region eu-west-1 \
  --api-image 123456789012.dkr.ecr.eu-west-1.amazonaws.com/bitajo-api:sha \
  --web-image 123456789012.dkr.ecr.eu-west-1.amazonaws.com/bitajo-web:sha \
  --out-dir /tmp/ecs
```

## Compose vs AWS

Local/VM staging remains `docker-compose.yml` + `docker-compose.staging.yml` (see `/workspace/docs/staging-deploy.md`). Use these ECS skeletons when promoting the same env contract to AWS.
