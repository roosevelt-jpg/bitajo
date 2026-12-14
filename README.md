# Sawa

Secure crypto-fintech wallet for **Ghana** and **Nigeria** (GHS + NGN).

> Repository: [`roosevelt-jpg/bitajo`](https://github.com/roosevelt-jpg/bitajo)

## Phase 1–5 + partner scaffolding

Production-ready monorepo. **Partner HTTP is live by default** (`PARTNERS_MODE=live`). Missing keys or a down provider fail closed with an unavailable state — Sawa never invents prices, catalogs, or partner results.

**Phase 1** — NG+GH foundation: KYC, VA deposits, payouts, crypto, convert, web  
**Phase 2** — USD receive, gift cards, bills, virtual USD cards  
**Phase 3** — Auto savings, checkout widget, referrals, B2B portal  
**Phase 4** — KES/ZAR/UGX/RWF scaffolding (flags off), harden, DR/pen-test/SOC2 docs  
**Phase 5 — Production launch readiness**
- Ops console (`/ops`) — feature flags, gift-card fraud queue, audit, corridor snapshot
- Travel Rule VASP messaging stubs (`/v1/travel-rule/evaluate`, flag `travel.rule` default off)
- Demo seed + API smoke scripts (`pnpm seed:demo`, `pnpm smoke:api`)
- Installable PWA manifest + icons
- Docker Compose + staging overlay

### Layout

```
apps/api          NestJS API (JWT AuthZ, PIN step-up, KYC mock vendor, support, P2P)
apps/web          Next.js App Router + PWA manifest
apps/mobile       Expo scaffold (install inside folder; not in pnpm workspace)
packages/*        shared, db, partners (Paystack/Reloadly/Lithic + HTTP USD/biller/expansion)
scripts/          seed-demo.mjs, smoke-api.mjs
docs/             partners, staging, DR, pen-test, SOC2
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

Staging-style stack (separate volumes / ports):

```bash
cp .env.example .env.staging
docker compose -f docker-compose.yml -f docker-compose.staging.yml --env-file .env.staging up --build -d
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

### Partners

Default `PARTNERS_MODE=live`. Live adapters fail closed without required env keys. CoinGecko quotes public market prices with no key. See [`docs/partners.md`](docs/partners.md) for the host key list.

### Deploy / staging

1. Secrets manager for JWT / webhook / partner secrets — never commit live values.  
2. Keep `PARTNERS_MODE=live`. Add the partner keys in `docs/partners.md` before customer rails succeed.  
3. `pnpm db:push` (or migrate) before API roll.  
4. Keep `corridor.*` and `travel.rule` off until counsel/partners ready.  
5. `pnpm smoke:api` in staging after deploy.  
6. Full runbook: [`docs/staging-deploy.md`](docs/staging-deploy.md)  
7. See `docs/dr-backup.md` and `docs/pen-test-checklist.md` before production.

**Staging URL (compose / VM):** `http://<host>:3000` (web), `http://<host>:3001` (API).  
**Planned public staging:** `https://staging.sawamoney.com` / `https://api.staging.sawamoney.com`.  
**Fly.io:** blocked on agent host — use compose on a Linux VM; see staging runbook.

### Feature flags (Phase 5 additions)

| Flag | Default | Purpose |
|---|---|---|
| `ops.console` | on | Ops dashboard APIs |
| `travel.rule` | **off** | Queue Travel Rule messages when above threshold |

### Scripts

| Script | Purpose |
|---|---|
| `pnpm dev` | API + web |
| `pnpm test` | Unit tests (Phase 1–5 + partners mode) |
| `pnpm smoke:api` | Health + corridor default-off check |
| `pnpm seed:demo` | Create NG+GH demo users via API |

### Docs

- [`docs/partners.md`](docs/partners.md)  
- [`docs/firebase-auth.md`](docs/firebase-auth.md)  
- [`docs/staging-deploy.md`](docs/staging-deploy.md)  
- [`docs/dr-backup.md`](docs/dr-backup.md)  
- [`docs/pen-test-checklist.md`](docs/pen-test-checklist.md)  
- [`docs/soc2-controls-checklist.md`](docs/soc2-controls-checklist.md)  

### Design

**Sahel Midnight Ledger** — charcoal-teal (`#0B1C1F`), sand (`#D2B48C`), mint (`#3DDC97`).
