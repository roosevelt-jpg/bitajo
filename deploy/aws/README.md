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
5. **PARTNERS_MODE=mock** until Paystack/custodian/Reloadly/Lithic keys are in Secrets Manager.
6. **OTEL** — set `OTEL_EXPORTER_OTLP_ENDPOINT` to ADOT sidecar or Amazon Managed Prometheus / X-Ray collector (`:4318` HTTP).
7. **Health** — ALB target group uses `GET /v1/health` (API) and `/` (web).
8. **Migrations** — run `prisma migrate deploy` as a one-off ECS task before rolling API.
9. **Backups** — RDS automated backups ≥7 days; point-in-time recovery on.
10. **WAF** — optional AWS WAF on ALB for auth/login rate rules.

## Compose vs AWS

Local/VM staging remains `docker-compose.yml` + `docker-compose.staging.yml` (see `/workspace/docs/staging-deploy.md`). Use these ECS skeletons when promoting the same env contract to AWS.
