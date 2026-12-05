# Bitajo — SOC 2–oriented control checklist

Internal readiness checklist (not an attestation). Maps common TSC themes to Bitajo controls.

## Security

| Control theme | Bitajo evidence |
|---|---|
| Access control | MFA for users; staff RBAC planned; API keys hashed (SHA-256) |
| Encryption in transit | TLS on deployed edges; HSTS at CDN/load balancer |
| Encryption at rest | Managed DB encryption; KYC objects envelope-encrypted (design) |
| Secrets management | `.env.example` placeholders only; prod via secrets manager |
| Vulnerability management | CI typecheck/lint/tests; dependency audit in CI |
| Logging & monitoring | Audit events; `/v1/health` + `/v1/health/metrics` hooks |

## Availability

| Control theme | Bitajo evidence |
|---|---|
| Backup / restore | See `docs/dr-backup.md`; PITR + quarterly drill |
| Incident response | SEV1–3 sketched in DR notes; feature-flag kill switches |
| Capacity / rate limits | Nest throttler: default 90/min, auth 12/min, money 40/min |

## Processing integrity

| Control theme | Bitajo evidence |
|---|---|
| Ledger integrity | Double-entry `LedgerService`; unit tests for balanced journals |
| Idempotency | Unique keys on payouts, gift cards, bills, top-ups, checkout |
| Change management | GitHub `main` + CI gate; no live secrets in repo |

## Confidentiality / privacy

| Control theme | Bitajo evidence |
|---|---|
| Data minimization | Card PAN tokenized; PIN never logged |
| Geo allowlist | Launch NG+GH; expansion corridors flag-off |
| Retention | Counsel-driven (≥5–7y financial/KYC) — see Phase 0 compliance doc in Project store |

## Open before Type II window

- [ ] Formal access reviews for staff SSO
- [ ] Vendor SOC reports for custodian / KYC / card BIN
- [ ] Completed pen-test with criticals closed (`docs/pen-test-checklist.md`)
- [ ] Evidence pack: CI logs, restore drill report, incident tabletop notes
