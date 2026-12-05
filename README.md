# Bitajo

Secure crypto-fintech wallet for **Ghana** and **Nigeria** (GHS + NGN).

> Repository: [`roosevelt-jpg/cedar-wallet`](https://github.com/roosevelt-jpg/cedar-wallet) (rename pending). Product brand is **Bitajo**.

## Phase 1–3

Production-ready monorepo with mocks/adapters (no live secrets):

**Phase 1**
- Omnibus custodian interfaces + mocks (no home-rolled keys)
- NGN/GHS VA deposits, name-enquiry payouts, crypto addresses, RFQ convert with TTL + ledger settlement
- Idempotent webhooks and per-rail feature-flag kill switches
- Mobile-first Next.js web (Sahel Midnight Ledger)

**Phase 2 — Spend & lifestyle**
- USD receive, gift-card sell + fraud queue, NG+GH bills, virtual USD cards (PIN/3DS/limits)

**Phase 3 — Growth & B2B**
- **Auto savings** — USD/BTC schedules; lock into held balance; run/unlock with ledger legs
- **Merchant checkout widget** — create session → payer widget → wallet transfer
- **Referrals** — invite codes; $5 USD reward after qualified deposit (demo qualify endpoint)
- **Business portal** — org + sandbox KYB, API keys, signed outbound webhooks, sandbox NGN/GHS payout API
- Feature flags / kill switches; ledger + idempotency + webhook signature tests

### Layout

```
apps/api          NestJS API
apps/web          Next.js App Router (mobile-first Bitajo UI)
packages/db       Prisma schema + client
packages/shared   Country/asset constants, feature flags, minor-unit helpers
packages/partners Fiat NG/GH + USD + gift cards + billers + cards + custodian adapters/mocks
```

### Run locally (web + API)

```bash
# 1) Env
cp .env.example .env

# 2) Install
pnpm install

# 3) Infrastructure
docker compose up -d postgres redis

# 4) Database
pnpm db:generate
pnpm db:push

# 5) Dev servers (API :3001, web :3000)
pnpm dev
```

Or separately:

```bash
pnpm dev:api   # http://localhost:3001/v1/health
pnpm dev:web   # http://localhost:3000
```

Web talks to the API via `NEXT_PUBLIC_API_URL` (default `http://localhost:3001`).

Suggested smoke path:

1. Open http://localhost:3000 → **Get started** → pick NG or GH  
2. Sign up → KYC L1 → Deposit simulate  
3. Phase 2: USD / Gifts / Bills / Cards  
4. Phase 3: **Save** plan → Run · **Checkout** create → pay widget · **Refer** · **Business** org → KYB → API key → webhook  

### Feature flags (kill switches)

| Flag | Rail |
|---|---|
| `savings.auto` | Auto savings schedules |
| `checkout.merchant` | Merchant checkout widget |
| `referrals` | Referral codes / rewards |
| `b2b.api` / `b2b.kyb` | Business APIs / KYB |

Override locally with `FEATURE_FLAG_OVERRIDES=savings.auto=false,b2b.api=false`.

### B2B sandbox payout

```bash
curl -X POST http://localhost:3001/v1/business/sandbox/payouts \
  -H "Authorization: Bearer bj_test_…" \
  -H "Content-Type: application/json" \
  -d '{"amountMinor":"100000","bankCode":"058","accountNumber":"0123456789","accountName":"Demo","idempotencyKey":"po-demo-001"}'
```

### Scripts

| Script | Purpose |
|---|---|
| `pnpm dev` | API + web together |
| `pnpm typecheck` | Typecheck all packages |
| `pnpm lint` | Lint / typecheck gates |
| `pnpm test` | Ledger + Phase 1–3 unit tests |
| `pnpm db:push` | Push Prisma schema to local Postgres |

### Design

**Sahel Midnight Ledger** — charcoal-teal (`#0B1C1F`), sand (`#D2B48C`), mint (`#3DDC97`). Motions: balance glow, quote TTL ring, success check morph. `prefers-reduced-motion` respected.

### Security notes

- No live payment, USD, gift-card, biller, card-program, or B2B secrets — `.env.example` placeholders only.
- Ledger amounts are integer minor units (`BigInt`).
- API keys stored as SHA-256 hashes; raw secret shown once.
- Outbound webhooks signed with HMAC-SHA256 (`signOutboundWebhook`).
- Mutating money APIs require idempotency keys.
