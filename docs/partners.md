# Partner adapters

Bitajo talks to banks, custodians, and card programs through `@bitajo/partners`.  
**Default is mock** — no live partner HTTP until you set env flags and supply keys.

## Mode selection

| Variable | Effect |
|---|---|
| `PARTNERS_MODE` | Global default: `mock` (ship default) or `live` |
| `FIAT_ADAPTER_MODE` | Override NG/GH fiat only |
| `CUSTODIAN_ADAPTER_MODE` | Override crypto custodian only |
| `CARD_ADAPTER_MODE` | Override virtual-card program only |
| `USD_ADAPTER_MODE` | Override USD rail (live not shipped yet) |
| `GIFTCARD_ADAPTER_MODE` | Override gift cards (Reloadly when live) |
| `BILLER_ADAPTER_MODE` | Override billers (live not shipped yet) |
| `EXPANSION_ADAPTER_MODE` | Override KES/ZAR/UGX/RWF (live not shipped yet) |

Resolution: **per-rail override → `PARTNERS_MODE` → `mock`**.

Keep `PARTNERS_MODE=mock` in `.env` / staging until keys are ready. Flipping to `live` without keys makes live constructors throw `Missing required env …` at first call (fail-closed).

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

### Not live yet

USD receive, billers, and expansion corridors throw if mode is `live`. Stay on mock for those rails.

## Enabling live (when keys arrive)

1. Put secrets in the host secrets manager / Cursor Secrets / staging env — never commit them.
2. Copy names into local `.env` on the machine that runs the API (values from Cursor Secrets are not auto-injected into this repo).
3. Set `PARTNERS_MODE=live` **or** a single rail (`GIFTCARD_ADAPTER_MODE=live`, `CARD_ADAPTER_MODE=live`, etc.).
4. Point webhook URLs at `/v1/webhooks/...` and set matching `WEBHOOK_SECRET_*` where applicable.
5. Run `pnpm smoke:api` — still safe; smoke does not call partners.
6. Exercise one VA create / one gift-card catalog / one card issue in staging before production.

### Required vars for Reloadly + Lithic

```bash
# Gift cards (buy)
RELOADLY_CLIENT_ID=
RELOADLY_CLIENT_SECRET=
# RELOADLY_GIFT_CARDS_AUDIENCE=https://giftcards-sandbox.reloadly.com
# RELOADLY_BASE_URL=https://giftcards-sandbox.reloadly.com

# Virtual cards
LITHIC_API_KEY=
# LITHIC_BASE_URL=https://sandbox.lithic.com
```

If these are missing, keep `PARTNERS_MODE=mock` — mock catalog/purchase/cards continue to work.

## Local / CI

```bash
cp .env.example .env   # PARTNERS_MODE=mock
pnpm --filter @bitajo/partners test
pnpm typecheck
```

Factories live in `packages/partners/src/index.ts` (`createFiatAdapter`, `createCustodianAdapter`, `createGiftCardProcessor`, `createCardProgramAdapter`, …).
