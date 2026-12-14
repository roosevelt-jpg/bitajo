# Partner adapters

Bitajo talks to banks, custodians, KYC vendors, and card programs through `@bitajo/partners`.  
**Default is live.** Customer-facing rates, quotes, catalogs, KYC, bills, USD, gift cards, convert, and rails use live adapters only. Missing keys or a down provider fail closed (HTTP 503 / unavailable UI). Mock adapters stay in-tree for tests when `PARTNERS_MODE=mock` is set explicitly.

## Mode selection

| Variable | Effect |
|---|---|
| `PARTNERS_MODE` | Global default: `live` (ship default). Explicit `mock` is tests/dev only. **Host env flag only** — do not store as an App Secret. |
| `FIAT_ADAPTER_MODE` | Override NG/GH fiat only |
| `CUSTODIAN_ADAPTER_MODE` | Override crypto custodian only |
| `CARD_ADAPTER_MODE` | Override virtual-card program only |
| `USD_ADAPTER_MODE` | Override USD rail (Increase when `INCREASE_API_KEY` / `USD_PROVIDER=increase`; else HTTP) |
| `GIFTCARD_ADAPTER_MODE` | Override gift cards (Reloadly buy + Cardtonic sell when live) |
| `BILLER_ADAPTER_MODE` | Override billers (Flutterwave Bills when live; `BILLER_PROVIDER=http` for generic HTTP) |
| `EXPANSION_ADAPTER_MODE` | Override KES/ZAR/UGX/RWF (Flutterwave when `FLUTTERWAVE_SECRET_KEY` / `EXPANSION_PROVIDER=flutterwave`; else HTTP) |
| `FX_ADAPTER_MODE` | Override NGN↔GHS FX rates (Open Exchange Rates when live) |
| `KYC_ADAPTER_MODE` | Override KYC vendor (Youverify when live) |
| `CRYPTO_QUOTE_ADAPTER_MODE` | Override crypto convert quotes (CoinGecko by default; public feed, optional key) |

Resolution: **per-rail override → `PARTNERS_MODE` → `live`**. Only the literal `mock` selects mock adapters.

Runtime never falls back to mock when a key is missing. Live constructors throw `Missing required env …`; the API maps that to **503 `PARTNER_UNAVAILABLE`**.

## NGN↔GHS cross-hold + convert

- **Opt-in:** `POST /v1/wallets/:userId/cross-hold` (KYC L1+, flag `wallets.cross_hold`) provisions the foreign fiat wallet + liability. Home-currency VA deposits and local bank payouts stay country-scoped.
- **Convert pairs:** `NGN/GHS`, `GHS/NGN` (flag `convert.ngn_ghs`). Quote TTL matches crypto convert; accept is idempotent (`convert:{quoteId}`) and requires transaction PIN.
- **Rates:** `createFxRateAdapter` → **Open Exchange Rates** by default (`OpenExchangeRatesFxAdapter`) with `FX_API_KEY` (app_id). Alternates: `FX_PROVIDER=fixer|currencylayer` or `FX_PROVIDER=http` for a generic `{FX_BASE_URL}/v1/rates/{pair}` gateway. Missing key → convert quote 503.
- **Crypto convert quotes:** `createCryptoQuoteAdapter` → **CoinGecko** `simple/price` for BTC/ETH/USDT/USDC vs NGN/GHS (and expansion fiats when those corridor flags are on). Public feed — no key required. Fail-closed if the feed is down. Optional `COINGECKO_API_KEY`. ETH is a ledger/convert asset.
- **Markets / marketing ticker:** CoinGecko quotes BTC, ETH, USDT, USDC, **SOL, BNB, TRX**. No sample fallback table. Feed down → 503 and “Live rates unavailable”.

## Live adapters shipped (code only — keys user-owned)

### KYC — Youverify (NG + GH)

- Class: `YouverifyKycAdapter` via `createKycVendorAdapter`
- Env (required for live): `YOUVERIFY_API_KEY`
- Optional: `YOUVERIFY_BASE_URL` (default `https://api.youverify.co`), `YOUVERIFY_WEBHOOK_SECRET`, `YOUVERIFY_GH_VOTER_TYPE`
- Covers: NIN/BVN (NG), Ghana voter / SSNIT / passport; submit on `/kyc/submit`; status refresh `POST /kyc/vendor-status`; webhook `POST /webhooks/kyc`
- Screening: live Youverify `POST /v2/api/verifications/screening` (sanctions/PEP). Staff review remains the tier gate (no auto-approve).
- ID number for NIN/BVN/GHANA_CARD is the document `storageKey` (digit ID).
- Docs: https://doc.youverify.co

### Fiat — Paystack NG / GH

- Classes: `PaystackNigeriaFiatAdapter`, `PaystackGhanaFiatAdapter`
- Env: `PAYSTACK_SECRET_KEY` (required); optional `PAYSTACK_GH_SECRET_KEY`, `PAYSTACK_BASE_URL`, `PAYSTACK_VA_BANK`, `PAYSTACK_WEBHOOK_SECRET`
- Covers: dedicated VA create, name enquiry, transfer payout, webhook HMAC (`x-paystack-signature` / sha512)
- Webhook mapping: `charge.success` (+ legacy `amount_minor`) → credit via `mapPaystackWebhookPayload`; resolves `userId` from metadata or VA `account_number`
- Endpoint: `POST /webhooks/fiat/:country` (`NG`|`GH`)

### Custodian — Fireblocks

- Class: `FireblocksStyleCustodianAdapter`
- **Native JWT (preferred):** `FIREBLOCKS_API_KEY` + `FIREBLOCKS_SECRET_KEY` (RSA PEM; `\n` escaped OK)
  - Optional: `FIREBLOCKS_BASE_URL` (default `https://sandbox-api.fireblocks.io`), `FIREBLOCKS_VAULT_ACCOUNT_ID`, `FIREBLOCKS_WEBHOOK_SECRET`
- **Gateway fallback:** `CUSTODIAN_BASE_URL` + (`CUSTODIAN_API_KEY` or `CUSTODIAN_AUTH_HEADER`)
- Covers: deposit address / vault wallet create, withdraw transfer, webhook verify + `mapFireblocksWebhookPayload`
- Endpoint: `POST /webhooks/crypto`

### Gift cards — Reloadly (buy) + Cardtonic (sell)

**Choice:** Reloadly for catalog/purchase (global digital issuance). **Cardtonic** for used-card buyback/sell (Africa-focused; merchant Developer API — https://cardtonic.com/developer, base `https://api.cardtonic.com/v1`). Reloadly has no sell/buyback product.

- Live class: `LiveGiftCardProcessor` (`reloadly+cardtonic`)
- Env (required for live): `RELOADLY_CLIENT_ID`, `RELOADLY_CLIENT_SECRET`, `CARDTONIC_API_KEY`
- Optional Reloadly: `RELOADLY_GIFT_CARDS_AUDIENCE`, `RELOADLY_BASE_URL`, `RELOADLY_AUTH_URL`
- Optional Cardtonic: `CARDTONIC_BASE_URL`, `CARDTONIC_TRADE_PATH` (default `/trades`), `CARDTONIC_AUTH_HEADER`, `CARDTONIC_ENV`
- Fail-closed without both buy and sell secrets when mode is live

### Cards — Lithic virtual cards

- Class: `LithicCardProgramAdapter` (live default for `createCardProgramAdapter`)
- Env (required for live): `LITHIC_API_KEY`
- Optional: `LITHIC_BASE_URL` (default `https://sandbox.lithic.com`; production `https://api.lithic.com`)
- **PIN:** tries Lithic card `pin` update (`PATCH /v1/cards/{token}` then `POST …/pin`). If the program has no PIN enroll API, the call **fails closed** — Bitajo does not fake a successful issuer PIN. App transaction PIN is separate.
- **3DS:** sandbox uses Lithic `POST /v1/three_ds_authentication/simulate` and decision PATCH. Production 3DS is network/ACS-driven; Bitajo does **not** host a fake ACS URL. Challenge responses omit `acsUrl` unless Lithic returns one.

### USD receive — Increase (named) or HTTP sponsor bank

- Named live class: `IncreaseUsdRailAdapter` when `USD_PROVIDER=increase` or `INCREASE_API_KEY` is set
- Generic fallback: `HttpUsdRailAdapter` (`USD_RAIL_BASE_URL` + `USD_RAIL_API_KEY`)
- Inbound credit: `POST /webhooks/usd` (HMAC). `POST /usd/simulate-inbound` is mock/dev only and is rejected in production or live USD mode.

### Billers — Flutterwave Bills (named)

- Live default: `FlutterwaveBillerAdapter` (`FLUTTERWAVE_SECRET_KEY`)
- Generic HTTP remains available with `BILLER_PROVIDER=http` (`BILLER_BASE_URL` + `BILLER_API_KEY`)
- Missing `FLUTTERWAVE_SECRET_KEY` → bill catalog/pay fail closed (no mock biller list)

### Expansion corridors — Flutterwave or HTTP (KES/ZAR/UGX/RWF)

- Named live: `FlutterwaveExpansionCorridorAdapter` when Flutterwave key / `EXPANSION_PROVIDER=flutterwave`
- Generic: `HttpExpansionCorridorAdapter` (`EXPANSION_BASE_URL` + `EXPANSION_API_KEY`)
- Ledger assets KES/ZAR/UGX/RWF exist. Corridor / deposit / payout flags stay **default OFF**. Signup KYC country remains NG/GH.

### FX — Open Exchange Rates (primary)

- Class: `OpenExchangeRatesFxAdapter` (default live) / `FixerStyleFxRateAdapter` / `HttpFxRateAdapter`
- Env (required for live): `FX_API_KEY` (OXR `app_id`, or Fixer/CurrencyLayer `access_key`)
- Optional: `FX_PROVIDER=openexchangerates|fixer|currencylayer|http`, `FX_BASE_URL`, `FX_PROVIDER_NAME`
- Crosses NGN↔GHS from USD (OXR) or feed base (Fixer/CurrencyLayer)

## Enabling live data (host keys)

Runtime is already `PARTNERS_MODE=live`. Add these on the **API host** (and CoinGecko reachability for the web marketing rates route). Do not invent values. Do not paste secrets into chat.

1. Put secrets in the host secrets manager / staging env — **never commit them**.
2. Copy names into local `.env` on the machine that runs the API.
3. Point webhook URLs at `/v1/webhooks/fiat/NG`, `/v1/webhooks/fiat/GH`, `/v1/webhooks/crypto`, `/v1/webhooks/kyc`, `/v1/webhooks/usd`. Expansion fiat webhooks (when flags are on): `/v1/webhooks/fiat/KE|ZA|UG|RW`.
4. Run `pnpm smoke:api` — still safe; smoke does not call partners.
5. Exercise one VA create / one gift-card catalog+sell / one card issue / one NGN↔GHS quote / one KYC submit after keys exist.

Without the keys below, that rail returns **unavailable**. It does not serve mock prices, mock catalogs, or mock partner results.

### Required vars checklist (user-owned — host must set these before live data appears)

```bash
# Mode (host env — not an App Secret). Default is live; omit or set live.
PARTNERS_MODE=live

# KYC — Youverify (required for KYC submit / screening)
YOUVERIFY_API_KEY=
# YOUVERIFY_BASE_URL=https://api.youverify.co
# YOUVERIFY_WEBHOOK_SECRET=

# Fiat NG/GH — Paystack (required for virtual accounts, name enquiry, payouts)
PAYSTACK_SECRET_KEY=
# PAYSTACK_GH_SECRET_KEY=
# PAYSTACK_BASE_URL=https://api.paystack.co
# PAYSTACK_WEBHOOK_SECRET=

# Custodian — Fireblocks JWT (preferred) OR gateway
FIREBLOCKS_API_KEY=
FIREBLOCKS_SECRET_KEY=
# FIREBLOCKS_BASE_URL=https://sandbox-api.fireblocks.io
# FIREBLOCKS_VAULT_ACCOUNT_ID=0
# FIREBLOCKS_WEBHOOK_SECRET=
# — or gateway —
# CUSTODIAN_BASE_URL=
# CUSTODIAN_API_KEY=

# Gift cards — Reloadly buy + Cardtonic sell (both required)
RELOADLY_CLIENT_ID=
RELOADLY_CLIENT_SECRET=
CARDTONIC_API_KEY=
# CARDTONIC_BASE_URL=https://api.cardtonic.com/v1

# Virtual cards — Lithic
LITHIC_API_KEY=

# FX NGN↔GHS convert — Open Exchange Rates (primary)
FX_API_KEY=
# FX_PROVIDER=openexchangerates
# FX_PROVIDER=fixer
# FX_PROVIDER=currencylayer

# USD receive — Increase (preferred) OR generic HTTP rail
# INCREASE_API_KEY=
# INCREASE_WEBHOOK_SECRET=
# USD_RAIL_BASE_URL=
# USD_RAIL_API_KEY=
# USD_RAIL_WEBHOOK_SECRET=

# Bills — Flutterwave Bills (live default)
FLUTTERWAVE_SECRET_KEY=

# Crypto convert quotes + marketing/markets board — CoinGecko public feed
# No key required. Optional:
# COINGECKO_API_KEY=
# COINGECKO_BASE_URL=https://api.coingecko.com/api/v3

# Expansion corridors stay flag-off; when enabled, Flutterwave or EXPANSION_*
# EXPANSION_BASE_URL=
# EXPANSION_API_KEY=
# WEBHOOK_SECRET_EXPANSION=

# Webhook HMAC (rotate in production)
# WEBHOOK_SECRET_NGN=  WEBHOOK_SECRET_GHS=  WEBHOOK_SECRET_CRYPTO=
# WEBHOOK_SECRET_USD=  WEBHOOK_SECRET_KYC=
```

CoinGecko market/convert quotes can appear with no key if the public feed is reachable. Every partner rail above still needs its key. Missing keys → unavailable, never mock.

## Local / CI

```bash
cp .env.example .env   # PARTNERS_MODE=live (fail-closed without keys)
# Unit tests that need mock adapters: PARTNERS_MODE=mock
pnpm --filter @bitajo/partners test
pnpm typecheck
```

Factories live in `packages/partners/src/index.ts` (`createFiatAdapter`, `createCustodianAdapter`, `createGiftCardProcessor`, `createCardProgramAdapter`, `createKycVendorAdapter`, `createFxRateAdapter`, …).
