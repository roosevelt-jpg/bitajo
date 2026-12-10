# Partner adapters

Bitajo talks to banks, custodians, and card programs through `@bitajo/partners`.  
**Default is mock** — no live partner HTTP until you set env flags and supply keys.

## Mode selection

| Variable | Effect |
|---|---|
| `PARTNERS_MODE` | Global default: `mock` (ship default) or `live`. **Host env flag only** — do not store as an App Secret. |
| `FIAT_ADAPTER_MODE` | Override NG/GH fiat only |
| `CUSTODIAN_ADAPTER_MODE` | Override crypto custodian only |
| `CARD_ADAPTER_MODE` | Override virtual-card program only |
| `USD_ADAPTER_MODE` | Override USD rail (`HttpUsdRailAdapter` when live) |
| `GIFTCARD_ADAPTER_MODE` | Override gift cards (Reloadly when live) |
| `BILLER_ADAPTER_MODE` | Override billers (`HttpBillerAdapter` when live) |
| `EXPANSION_ADAPTER_MODE` | Override KES/ZAR/UGX/RWF (`HttpExpansionCorridorAdapter` when live) |
| `FX_ADAPTER_MODE` | Override NGN↔GHS FX rates (`HttpFxRateAdapter` when live) |

Resolution: **per-rail override → `PARTNERS_MODE` → `mock`**.

Keep `PARTNERS_MODE=mock` in `.env` / staging until keys are ready. Flipping to `live` without keys makes live constructors throw `Missing required env …` at first call (fail-closed).

## NGN↔GHS cross-hold + convert

- **Opt-in:** `POST /v1/wallets/:userId/cross-hold` (KYC L1+, flag `wallets.cross_hold`) provisions the foreign fiat wallet + liability. Home-currency VA deposits and local bank payouts stay country-scoped.
- **Convert pairs:** `NGN/GHS`, `GHS/NGN` (flag `convert.ngn_ghs`). Quote TTL matches crypto convert; accept is idempotent (`convert:{quoteId}`) and requires transaction PIN.
- **Rates:** `createFxRateAdapter` → `MockFxRateAdapter` by default; live `HttpFxRateAdapter` needs `FX_BASE_URL` + `FX_API_KEY` (fail-closed).

## Live adapters shipped (code only)

### Fiat — Paystack NG / GH

- Classes: `PaystackNigeriaFiatAdapter`, `PaystackGhanaFiatAdapter`
- Env: `PAYSTACK_SECRET_KEY` (required); optional `PAYSTACK_GH_SECRET_KEY`, `PAYSTACK_BASE_URL`, `PAYSTACK_VA_BANK`
- Covers: dedicated VA create, name enquiry, transfer payout, webhook HMAC (`sha512`)

### Custodian — Fireblocks-style HTTP

- Class: `FireblocksStyleCustodianAdapter`
- Env: `CUSTODIAN_BASE_URL` + (`CUSTODIAN_API_KEY` or `CUSTODIAN_AUTH_HEADER`)
- Optional: `CUSTODIAN_VAULT_ACCOUNT_ID`, `CUSTODIAN_PROVIDER_NAME`, `CUSTODIAN_WEBHOOK_SECRET`
- Covers: deposit address create, withdraw, webhook verify

### Gift cards — Reloadly (buy catalog + purchase)

- Class: `ReloadlyGiftCardAdapter`
- Env (required for live): `RELOADLY_CLIENT_ID`, `RELOADLY_CLIENT_SECRET`
- Optional: `RELOADLY_GIFT_CARDS_AUDIENCE` (default sandbox `https://giftcards-sandbox.reloadly.com`), `RELOADLY_BASE_URL`, `RELOADLY_AUTH_URL`
- Covers: product catalog (`listCatalog`), order/purchase (`purchase`); OAuth client-credentials (tokens cached; secrets never logged)
- Sell of used codes is **not** Reloadly — `submitSell` stays local mock fraud/settlement when this adapter is selected
- Factory: `createGiftCardProcessor` → Reloadly when live, `MockGiftCardProcessor` otherwise
- API: `GET /gift-cards/catalog/:userId`, `POST /gift-cards/buy`

### Cards — Lithic virtual cards

- Class: `LithicCardProgramAdapter` (live default for `createCardProgramAdapter`)
- Env (required for live): `LITHIC_API_KEY`
- Optional: `LITHIC_BASE_URL` (default `https://sandbox.lithic.com`; production `https://api.lithic.com`)
- Auth: raw API key in `Authorization` (no `Bearer` prefix)
- Covers: issue virtual card, freeze/unfreeze (`PAUSED`/`OPEN`), top-up (raises card `spend_limit`), spend controls
- PAN: only `last4` + tokenized handle stored — never full PAN in Bitajo DB
- Alternate generic BaaS client `HttpCardProgramAdapter` remains exported but is not the live factory default

### USD receive — HTTP sponsor bank

- Class: `HttpUsdRailAdapter`
- Env (required for live): `USD_RAIL_BASE_URL`, `USD_RAIL_API_KEY`
- Optional: `USD_RAIL_PROVIDER_NAME`
- Covers: create receive account (`POST /v1/receive-accounts`), optional simulate inbound (`POST /v1/inbound`), webhook HMAC (`sha256`)

### Billers — HTTP aggregator

- Class: `HttpBillerAdapter`
- Env (required for live): `BILLER_BASE_URL`, `BILLER_API_KEY`
- Optional: `BILLER_PROVIDER_NAME`
- Covers: list billers (`GET /v1/billers?country=`), pay bill (`POST /v1/payments`)

### Expansion corridors — HTTP fiat (KES/ZAR/UGX/RWF)

- Class: `HttpExpansionCorridorAdapter`
- Env (required for live): `EXPANSION_BASE_URL`, `EXPANSION_API_KEY`
- Optional: `EXPANSION_PROVIDER_NAME`
- Covers: VA create, name enquiry, payout (same surface as the mock corridor adapter)

### FX — NGN↔GHS rates

- Class: `HttpFxRateAdapter` (live) / `MockFxRateAdapter` (default)
- Env (required for live): `FX_BASE_URL`, `FX_API_KEY`
- Optional: `FX_PROVIDER_NAME`
- Covers: `GET /v1/rates/{pair}` → `{ rateScaled }` (1e8 scale, same as crypto convert)
- Factory: `createFxRateAdapter` — live without secrets fail-closes at construct

## Enabling live (when keys arrive)

1. Put secrets in the host secrets manager / Cursor Secrets / staging env — never commit them.
2. Copy names into local `.env` on the machine that runs the API (values from Cursor Secrets are not auto-injected into this repo).
3. Set `PARTNERS_MODE=live` **or** a single rail (`GIFTCARD_ADAPTER_MODE=live`, `CARD_ADAPTER_MODE=live`, `FX_ADAPTER_MODE=live`, etc.).
4. Point webhook URLs at `/v1/webhooks/...` and set matching `WEBHOOK_SECRET_*` where applicable.
5. Run `pnpm smoke:api` — still safe; smoke does not call partners.
6. Exercise one VA create / one gift-card catalog / one card issue / one NGN↔GHS quote in staging before production.

### Required vars for Reloadly + Lithic + USD/biller/expansion

```bash
# Gift cards (buy)
RELOADLY_CLIENT_ID=
RELOADLY_CLIENT_SECRET=
# RELOADLY_GIFT_CARDS_AUDIENCE=https://giftcards-sandbox.reloadly.com
# RELOADLY_BASE_URL=https://giftcards-sandbox.reloadly.com

# Virtual cards
LITHIC_API_KEY=
# LITHIC_BASE_URL=https://sandbox.lithic.com

# USD receive rail
USD_RAIL_BASE_URL=
USD_RAIL_API_KEY=
# USD_RAIL_PROVIDER_NAME=sponsor-bank

# Billers
BILLER_BASE_URL=
BILLER_API_KEY=

# Expansion corridors
EXPANSION_BASE_URL=
EXPANSION_API_KEY=

# NGN↔GHS FX (optional live)
FX_BASE_URL=
FX_API_KEY=
# FX_PROVIDER_NAME=fx-http
```

If these are missing, keep `PARTNERS_MODE=mock` — mock catalog/purchase/cards/USD/billers/FX continue to work.

## Local / CI

```bash
cp .env.example .env   # PARTNERS_MODE=mock
pnpm --filter @bitajo/partners test
pnpm typecheck
```

Factories live in `packages/partners/src/index.ts` (`createFiatAdapter`, `createCustodianAdapter`, `createGiftCardProcessor`, `createCardProgramAdapter`, …).
