# Bitajo — Penetration test checklist

Pre-engagement and remediation checklist for external pen-test (Phase 4).

## Scope (in)

- Public web (`apps/web`) and API (`apps/api` `/v1`)
- AuthN/Z: signup, login, TOTP, session/JWT
- Money rails mocks: deposits, payouts, convert, USD, gift cards, bills, cards, savings, checkout
- B2B sandbox: API keys, webhooks
- Feature-flag kill switches

## Scope (out / separate)

- Live payment / custodian / card BIN partners (no live secrets in repo)
- Mobile native apps (not shipped yet)
- Infrastructure account takeover of cloud console (covered by cloud shared-responsibility)

## Auth & session

- [ ] Brute-force / credential stuffing on `/v1/auth/login` (rate limits)
- [ ] MFA bypass / TOTP replay
- [ ] JWT alg confusion / none / weak secret
- [ ] Refresh token reuse / revocation
- [ ] Device binding bypass

## Money & ledger

- [ ] Idempotency key collision / replay for payout, gift-card, bill, card top-up, checkout
- [ ] Negative / overflow amounts (`BigInt` boundary)
- [ ] Cross-user IDOR on wallets, cards, checkout pay
- [ ] Unbalanced journal injection (should be impossible via public API)
- [ ] Webhook HMAC bypass / replay (`provider` + `providerEventId`)

## Cards & PCI surface

- [ ] PAN not returned in full (token only)
- [ ] PIN not logged
- [ ] 3DS challenge enumeration

## B2B

- [ ] API key brute-force / prefix oracle
- [ ] Webhook secret leakage
- [ ] Sandbox key used against live endpoints

## Expansion corridors

- [ ] Confirm `corridor.kes|zar|ugx|rwf` default **off**
- [ ] Confirm signup still NG/GH only (`isLaunchCountry`)
- [ ] Smoke endpoints require flag enablement

## Deliverables expected from tester

1. Critical / high findings with PoC
2. Remediation verification pass
3. Residual risk statement for go-live of any new corridor
