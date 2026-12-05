# Bitajo

Secure crypto-fintech wallet for **Ghana** and **Nigeria** (GHS + NGN).

> Repository: [`roosevelt-jpg/cedar-wallet`](https://github.com/roosevelt-jpg/cedar-wallet) (rename pending). Product brand is **Bitajo**.

## Phase 1–4

Production-ready monorepo with mocks/adapters (no live secrets):

**Phase 1** — NG+GH foundation: KYC, VA deposits, payouts, crypto, convert, web  
**Phase 2** — USD receive, gift cards, bills, virtual USD cards  
**Phase 3** — Auto savings, checkout widget, referrals, B2B portal  
**Phase 4 — Scale & harden**
- Expansion corridor **scaffolding** for **KES / ZAR / UGX / RWF** (flags **OFF** by default; NG+GH stay live)
- Tighter rate limits; observability metrics/trace hooks (`/v1/health/metrics`)
- Advanced fraud scoring stub (`fraud.advanced` default off)
- Docs: DR/backup, pen-test checklist, SOC2-oriented controls
- CI: typecheck, lint, tests, package build, secret scan, corridor-flag sanity

### Layout

```
apps/api          NestJS API
apps/web          Next.js App Router (mobile-first Bitajo UI)
packages/db       Prisma schema + client
packages/shared   Country/asset constants, feature flags, corridor helpers
packages/partners Fiat NG/GH + USD + gift cards + billers + cards + expansion corridor mocks
docs/             DR, pen-test, SOC2 checklists
```

### Run locally (web + API)

```bash
cp .env.example .env
pnpm install
docker compose up -d postgres redis
pnpm db:generate && pnpm db:push
pnpm dev
```

- API: http://localhost:3001/v1/health  
- Web: http://localhost:3000  
- Corridors: http://localhost:3001/v1/corridors  

### Deploy / staging notes

1. **Never** commit live secrets — use a secrets manager; `.env.example` is placeholders only.  
2. Set `DATABASE_URL`, `JWT_*`, `CORS_ORIGIN`, and adapter modes (`*_ADAPTER_MODE=mock` until partners are wired).  
3. Run `pnpm db:push` (or migrate) against staging Postgres before rolling the API.  
4. Keep expansion flags off unless intentionally enabling a corridor:

```bash
# Explicit enable example (staging only)
FEATURE_FLAG_OVERRIDES=corridor.kes=true,deposits.kes=true,payouts.kes=true
```

5. Smoke: `/v1/health` → `/v1/corridors` (expansion `enabled: false`) → NG/GH signup path.  
6. Observability: scrape `/v1/health/metrics` or wire `OTEL_*` exporters in the host environment.  
7. Before production corridor go-live: local KYC partner, pen-test closeout (`docs/pen-test-checklist.md`), DR drill (`docs/dr-backup.md`).

### Feature flags

| Flag | Default | Purpose |
|---|---|---|
| `deposits.ngn` / `payouts.ghs` / … | **on** | Live NG+GH rails |
| `corridor.kes\|zar\|ugx\|rwf` | **off** | Expansion corridor master switches |
| `deposits.kes` / `payouts.zar` / … | **off** | Expansion deposit/payout rails |
| `fraud.advanced` | **off** | Advanced fraud stub scoring |

### Scripts

| Script | Purpose |
|---|---|
| `pnpm dev` | API + web |
| `pnpm typecheck` / `pnpm lint` | Gates |
| `pnpm test` | Ledger + Phase 1–4 unit tests |
| `pnpm db:push` | Push Prisma schema |

### Docs

- [`docs/dr-backup.md`](docs/dr-backup.md) — RPO/RTO, failover, drills  
- [`docs/pen-test-checklist.md`](docs/pen-test-checklist.md) — pen-test scope  
- [`docs/soc2-controls-checklist.md`](docs/soc2-controls-checklist.md) — SOC 2–oriented controls  

### Design

**Sahel Midnight Ledger** — charcoal-teal (`#0B1C1F`), sand (`#D2B48C`), mint (`#3DDC97`).

### Security notes

- No live payment or partner secrets in git.  
- Ledger amounts are integer minor units (`BigInt`).  
- Expansion countries are **not** signup-eligible until `isLaunchCountry` is extended after flag go-live.  
- Rate limits: 90 req/min default, 12/min auth, 40/min money bucket.
