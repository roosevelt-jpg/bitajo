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
| `GIFTCARD_ADAPTER_MODE` | Override gift cards (live not shipped yet) |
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

### Cards — generic BaaS HTTP

- Class: `HttpCardProgramAdapter`
- Env: `CARD_PROGRAM_BASE_URL`, `CARD_PROGRAM_API_KEY`
- Optional: `CARD_PROGRAM_PROVIDER_NAME`
- Covers: issue, freeze, PIN, spend controls, top-up, 3DS challenge/resolve

### Not live yet

USD receive, gift cards, billers, and expansion corridors throw if mode is `live`. Stay on mock for those rails.

## Enabling live (when keys arrive)

1. Put secrets in the host secrets manager / staging env — never commit them.
2. Set `PARTNERS_MODE=live` **or** set a single rail (`FIAT_ADAPTER_MODE=live`, etc.).
3. Point webhook URLs at `/v1/webhooks/...` and set matching `WEBHOOK_SECRET_*`.
4. Run `pnpm smoke:api` — still safe; smoke does not call partners.
5. Exercise one VA create / one deposit webhook in staging before production.

## Local / CI

```bash
cp .env.example .env   # PARTNERS_MODE=mock
pnpm test              # includes resolvePartnerMode unit tests
```

Factories live in `packages/partners/src/index.ts` (`createFiatAdapter`, `createCustodianAdapter`, `createCardProgramAdapter`, …).
