# Bitajo

Secure crypto-fintech wallet for **Ghana** and **Nigeria** (GHS + NGN).

> Repository: [`roosevelt-jpg/cedar-wallet`](https://github.com/roosevelt-jpg/cedar-wallet) (rename pending). Product brand is **Bitajo**.

## Phase 1 foundation + rails + web

Production-ready monorepo with:

- Omnibus custodian interfaces + mocks (no home-rolled keys)
- NGN/GHS VA deposits, name-enquiry payouts, crypto addresses, RFQ convert with TTL + ledger settlement
- Idempotent webhooks and per-rail feature-flag kill switches
- Mobile-first Next.js web (Sahel Midnight Ledger): country → auth → MFA → KYC → home → deposit/withdraw/convert → history → support
- TypeScript: NestJS API + Next.js + Prisma/Postgres

### Layout

```
apps/api          NestJS API
apps/web          Next.js App Router (mobile-first Bitajo UI)
packages/db       Prisma schema + client
packages/shared   Country/asset constants, minor-unit helpers
packages/partners Fiat NG/GH + custodian adapter interfaces and mocks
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
3. Home → Deposit → Get VA / Simulate deposit → Convert / Withdraw → History  

### Scripts

| Script | Purpose |
|---|---|
| `pnpm dev` | API + web together |
| `pnpm typecheck` | Typecheck all packages |
| `pnpm lint` | Lint / typecheck gates |
| `pnpm test` | Ledger + rails unit tests |
| `pnpm db:push` | Push Prisma schema to local Postgres |

### Design

**Sahel Midnight Ledger** — charcoal-teal (`#0B1C1F`), sand (`#D2B48C`), mint (`#3DDC97`). Motions: balance glow, quote TTL ring, success check morph. `prefers-reduced-motion` respected.

### Security notes

- No live payment or custodian secrets — `.env.example` placeholders only.
- Ledger amounts are integer minor units (`BigInt`).
- Webhooks verify HMAC and dedupe on `(provider, providerEventId)`.

### License

Proprietary — all rights reserved.
