# Bitajo

Secure crypto-fintech wallet for **Ghana** and **Nigeria** (GHS + NGN).

> Repository: [`roosevelt-jpg/cedar-wallet`](https://github.com/roosevelt-jpg/cedar-wallet) (rename pending). Product brand is **Bitajo**.

## Phase 1 foundation + rails

This monorepo ships the production-ready foundation and fiat/crypto rails:

- **Omnibus custodian** interfaces + mocks (no home-rolled keys)
- Partner license path first; assets **BTC / USDT / USDC** (gift cards deferred)
- Home-currency liability only (NG→NGN, GH→GHS); no consumer P2P
- TypeScript: NestJS API + Next.js web + Prisma/Postgres
- Double-entry ledger (sole balance writer), MFA/device binding hooks, idempotent webhooks, feature flags
- **Rails:** NGN/GHS VA deposits, name-enquiry bank payouts, crypto deposit addresses, RFQ convert (crypto↔NGN/GHS) with firm TTL + ledger settlement
- Design: **Sahel Midnight Ledger** (charcoal-teal, sand, mint)

Key API routes: `/v1/payments/*`, `/v1/convert/quote|accept`, `/v1/webhooks/fiat/:country`, `/v1/webhooks/crypto`

### Layout

```
apps/api          NestJS API (auth, KYC, ledger, wallets, payments, convert, webhooks, health)
apps/web          Next.js App Router (country, auth, balances, deposit/withdraw/convert, history)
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
| `pnpm test` | Ledger + rails unit tests (quote expiry, webhook dedupe, convert/payout invariants) |
| `pnpm test:ledger` | API test suite |

### Security notes

- No live payment or custodian secrets in the repo — `.env.example` uses placeholders only.
- Ledger amounts are **integer minor units** (`BigInt`); never floating balances as source of truth.
- Webhooks verify HMAC signatures and dedupe on `(provider, providerEventId)`.
- Per-rail feature-flag kill switches: `deposits.ngn|ghs`, `payouts.ngn|ghs`, `convert.crypto_ngn|ghs`, `crypto.deposit|withdraw`.

### License

Proprietary — all rights reserved.
