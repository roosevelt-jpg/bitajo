# Bitajo mobile (Expo) — full feature parity

Production-oriented Expo Router app for Ghana + Nigeria, aligned with Bitajo web.

## Features

- **Auth:** signup (NG/GH), login + TOTP, SecureStore session, stable device fingerprint, biometric unlock, push registration
- **Home:** balances
- **Move:** deposit/VA, withdraw, convert, P2P send, crypto withdraw, history
- **Spend:** virtual cards (issue/freeze/limits/PIN/3DS/top-up), bills, gift-card buy+sell+orders, USD receive + simulate inbound, checkout sessions
- **More:** KYC, security (PIN/TOTP/biometrics), savings (pause/resume/run/unlock), referrals (ensure/apply/rewards), business (orgs/KYB/API keys/webhooks), ops staff console, support, settings (country)

## Install (local)

Mobile stays **outside** the pnpm workspace.

```bash
cd apps/mobile
npm install --no-workspaces
npx expo start
```

Set `EXPO_PUBLIC_API_URL` (default `http://localhost:3001`).

## Partners

- `PARTNERS_MODE=mock` until live keys
- Gift-card buy → Reloadly when live; sell/fraud queue available in mock
- Cards → Lithic when live (controls/PIN/3DS UI ready)

## Store builds

See [`/workspace/docs/mobile-store-submission.md`](../../docs/mobile-store-submission.md).

```bash
eas build --profile production --platform all
eas submit --profile production --platform all
```

Replace EAS `projectId` (app.json `extra.eas.projectId` + updates URL after `eas init`), Apple/Play credentials, and `google-services.json` before submit.

`pnpm lint` typechecks and runs `react/jsx-no-literals` as warnings (see `.eslintrc.cjs`) until copy is fully CMS/`t()`-driven.

CMS/prefs storage lives in `lib/kv.ts` (AsyncStorage). Swap the `backend` there to MMKV after `eas init` / native builds — callers stay the same.
