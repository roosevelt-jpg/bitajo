# Bitajo

Secure crypto-fintech wallet for **Ghana** and **Nigeria** (GHS + NGN).

> Repository: [`roosevelt-jpg/cedar-wallet`](https://github.com/roosevelt-jpg/cedar-wallet) (rename pending). Product brand is **Bitajo**.

## Phase 1–5

Production-ready monorepo with mocks/adapters (no live secrets):

**Phase 1** — NG+GH foundation: KYC, VA deposits, payouts, crypto, convert, web  
**Phase 2** — USD receive, gift cards, bills, virtual USD cards  
**Phase 3** — Auto savings, checkout widget, referrals, B2B portal  
**Phase 4** — KES/ZAR/UGX/RWF scaffolding (flags off), harden, DR/pen-test/SOC2 docs  
**Phase 5 — Production launch readiness**
- Ops console (`/ops`) — feature flags, gift-card fraud queue, audit, corridor snapshot
- Travel Rule VASP messaging stubs (`/v1/travel-rule/evaluate`, flag `travel.rule` default off)
- Demo seed + API smoke scripts (`pnpm seed:demo`, `pnpm smoke:api`)
- Installable PWA manifest + icons
- Docker Compose stack for staging-style runs

### Layout

```
apps/api          NestJS API
apps/web          Next.js App Router + PWA manifest
packages/*        shared, db, partners
scripts/          seed-demo.mjs, smoke-api.mjs
docs/             DR, pen-test, SOC2 checklists
```

### Run locally

```bash
cp .env.example .env
pnpm install
docker compose up -d postgres redis
pnpm db:generate && pnpm db:push
pnpm dev
```

Optional full stack containers:

```bash
docker compose up --build
```

### Smoke / seed

```bash
# API must be up
pnpm smoke:api
pnpm seed:demo
```

Ops console: http://localhost:3000/ops  
Corridors: http://localhost:3001/v1/corridors  
Health metrics: http://localhost:3001/v1/health/metrics  

### Deploy / staging notes

1. Secrets manager for JWT / webhook secrets — never commit live values.  
2. `pnpm db:push` (or migrate) before API roll.  
3. Keep `corridor.*` and `travel.rule` off until counsel/partners ready.  
4. `pnpm smoke:api` in staging after deploy.  
5. See `docs/dr-backup.md` and `docs/pen-test-checklist.md` before production.

### Feature flags (Phase 5 additions)

| Flag | Default | Purpose |
|---|---|---|
| `ops.console` | on | Ops dashboard APIs |
| `travel.rule` | **off** | Queue Travel Rule messages when above threshold |

### Scripts

| Script | Purpose |
|---|---|
| `pnpm dev` | API + web |
| `pnpm test` | Unit tests (Phase 1–5) |
| `pnpm smoke:api` | Health + corridor default-off check |
| `pnpm seed:demo` | Create NG+GH demo users via API |

### Docs

- [`docs/dr-backup.md`](docs/dr-backup.md)  
- [`docs/pen-test-checklist.md`](docs/pen-test-checklist.md)  
- [`docs/soc2-controls-checklist.md`](docs/soc2-controls-checklist.md)  

### Design

**Sahel Midnight Ledger** — charcoal-teal (`#0B1C1F`), sand (`#D2B48C`), mint (`#3DDC97`).
