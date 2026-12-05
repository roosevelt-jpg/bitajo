# Bitajo mobile (Expo) — store-ready

Production-oriented Expo Router app for Ghana + Nigeria.

## Features

- **Auth:** signup (NG/GH), login + TOTP, SecureStore session, biometric unlock, push registration
- **Home:** balances
- **Move:** deposit/VA, withdraw, convert, P2P send, crypto withdraw, history
- **Spend:** virtual cards, bills, gift-card buy, USD receive account
- **More:** KYC, security (PIN/TOTP/biometrics), savings, referrals, support, settings

## Install (local)

Mobile stays **outside** the pnpm workspace.

```bash
cd apps/mobile
npx expo install
npx expo start
```

Set `EXPO_PUBLIC_API_URL` (default `http://localhost:3001`).

## Store builds

See [`/workspace/docs/mobile-store-submission.md`](../../docs/mobile-store-submission.md).

```bash
eas build --profile production --platform all
eas submit --profile production --platform all
```

Replace EAS `projectId`, Apple/Play credentials, and `google-services.json` before submit.
