# Bitajo

Secure crypto-fintech wallet for **Ghana** and **Nigeria** (GHS + NGN).

> Repository: [`roosevelt-jpg/cedar-wallet`](https://github.com/roosevelt-jpg/cedar-wallet) (rename pending). Product brand is **Bitajo**.

## Phase 1 + Phase 2

Production-ready monorepo with mocks/adapters (no live secrets):

**Phase 1**
- Omnibus custodian interfaces + mocks (no home-rolled keys)
- NGN/GHS VA deposits, name-enquiry payouts, crypto addresses, RFQ convert with TTL + ledger settlement
- Idempotent webhooks and per-rail feature-flag kill switches
- Mobile-first Next.js web (Sahel Midnight Ledger): country → auth → MFA → KYC → home → deposit/withdraw/convert → history → support

**Phase 2 — Spend & lifestyle**
- **USD receive** accounts for NG + GH users (ledger + mock USD rail; simulate inbound ACH/wire)
- **Gift cards** sell-first (buy = optional stub): fraud queue hooks, settle to NGN or GHS by country
- **Bills/utilities** for NG and GH biller sets (airtime / data / electricity / cable) via mock biller
- **Virtual USD card** issue / freeze / top-up via card program mock; PIN + 3DS hooks; spend controls/limits
- Web screens for each flow; feature flags / kill switches; ledger + idempotency tests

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
2. Sign up → enroll TOTP (optional skip) → start KYC L1  
3. Home → Deposit → Simulate deposit → Convert / Withdraw  
4. Phase 2: **USD** → Get USD account → Simulate inbound → **Gifts** sell → **Bills** pay → **Cards** issue / top-up / PIN / 3DS  

### Feature flags (kill switches)

| Flag | Rail |
|---|---|
| `deposits.usd` | USD receive inbound |
| `giftcards.sell` / `giftcards.buy` | Gift-card sell / buy stub |
| `bills.ng` / `bills.gh` | Country bill catalogs |
| `cards.issue` / `cards.topup` | Virtual card issue / top-up |

Override locally with `FEATURE_FLAG_OVERRIDES=deposits.usd=false,cards.issue=false`.

### Scripts

| Script | Purpose |
|---|---|
| `pnpm dev` | API + web together |
| `pnpm typecheck` | Typecheck all packages |
| `pnpm lint` | Lint / typecheck gates |
| `pnpm test` | Ledger + rails + Phase 2 unit tests |
| `pnpm db:push` | Push Prisma schema to local Postgres |

### Design

**Sahel Midnight Ledger** — charcoal-teal (`#0B1C1F`), sand (`#D2B48C`), mint (`#3DDC97`). Motions: balance glow, quote TTL ring, success check morph. `prefers-reduced-motion` respected.

### Security notes

- No live payment, USD, gift-card, biller, or card-program secrets — `.env.example` placeholders only.
- Ledger amounts are integer minor units (`BigInt`).
- Card PAN is tokenized (`panToken`); PIN never logged; 3DS via mock ACS URL.
- Webhooks verify HMAC and dedupe on `(provider, providerEventId)`.
- Mutating money APIs require idempotency keys (payouts, gift-card sell, bills, card top-up).
