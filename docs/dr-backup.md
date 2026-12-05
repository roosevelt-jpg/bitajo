# Bitajo — Disaster recovery & backup

> Ops notes for Phase 4 hardening. Not a substitute for a tested runbook sign-off.

## Targets

| Objective | Target |
|---|---|
| RPO (ledger + identity) | ≤ 5 minutes (Postgres PITR) |
| RTO (API + web) | ≤ 1 hour |
| Backup retention | ≥ 30 days daily; ≥ 7 years for KYC/financial artifacts (counsel) |

## Data classes

1. **Ledger + wallets** — Postgres primary; continuous WAL archiving
2. **KYC / ID images** — encrypted object storage; separate restore path
3. **Secrets** — cloud secrets manager / KMS; never in git or images
4. **Audit events** — append-only; restore with ledger for forensic completeness

## Backup practice

- Enable Postgres PITR (or managed equivalent) in staging and production
- Nightly logical dump to a second region for break-glass
- Quarterly restore drill: restore to isolated DB → run `pnpm --filter @bitajo/api test` + ledger balance check
- Document drill results (date, duration, gaps) in the ops channel

## Failover sketch

1. Page on-call (SEV1: ledger imbalance, payout failure spike, auth outage)
2. Freeze risky rails via feature flags (`payouts.*`, `deposits.*`, `corridor.*`)
3. Promote / restore Postgres to last known good; verify `SELECT 1` + sample journal balance
4. Redeploy API/web from signed `main` artifact
5. Re-enable rails gradually (NG/GH first; expansion corridors stay off)

## Expansion corridors

KES / ZAR / UGX / RWF are **scaffolded and flag-off**. Do not enable in DR drills until the corridor has its own local KYC partner and payout soak.
