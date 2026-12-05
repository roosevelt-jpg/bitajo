# Bitajo

Secure crypto-fintech wallet for **Ghana** and **Nigeria** (GHS + NGN).

> Repository: [`roosevelt-jpg/cedar-wallet`](https://github.com/roosevelt-jpg/cedar-wallet) (rename pending). Product brand is **Bitajo**.

## Phase 1 foundation

This monorepo ships the production-ready foundation:

- **Omnibus custodian** interfaces + mocks (no home-rolled keys)
- Partner license path first; assets **BTC / USDT / USDC** (gift cards deferred)
- Home-currency liability only (NG→NGN, GH→GHS); no consumer P2P
- TypeScript: NestJS API + Next.js web + Prisma/Postgres
- Double-entry ledger (sole balance writer), MFA/device binding hooks, idempotent webhooks, feature flags
- Design: **Sahel Midnight Ledger** (charcoal-teal, sand, mint)

### Layout

```
apps/api          NestJS API (auth, KYC stubs, ledger, wallets, convert, webhooks, health)
apps/web          Next.js App Router (country, auth, balances, deposit/withdraw/convert shells, history)
packages/db       Prisma schema + client
packages/shared   Country/asset constants, minor-unit helpers
packages/partners Fiat NG/GH + custodian adapter interfaces and mocks
```

### Quick start

```bash
cp .env.example .env
pnpm install
docker compose up -d postgres redis
pnpm db:generate
pnpm db:push
pnpm dev
```

- Web: http://localhost:3000  
- API: http://localhost:3001/v1/health  

### Scripts

| Script | Purpose |
|---|---|
| `pnpm typecheck` | Typecheck all packages |
| `pnpm lint` | Lint / typecheck gates |
| `pnpm test` | Includes ledger double-entry unit tests |
| `pnpm test:ledger` | Ledger tests only |

### Security notes

- No live payment or custodian secrets in the repo — `.env.example` uses placeholders only.
- Ledger amounts are **integer minor units** (`BigInt`); never floating balances as source of truth.
- Webhooks verify HMAC signatures and dedupe on `(provider, providerEventId)`.

### License

Proprietary — all rights reserved.
