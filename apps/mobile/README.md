# Bitajo mobile (Expo) — full feature parity

Production-oriented Expo Router app for Ghana + Nigeria, aligned with Bitajo web.

## Features

- **Auth:** signup (NG/GH), login + TOTP, SecureStore session, stable device fingerprint, biometric unlock, push registration
- **Home:** balances
- **Move:** deposit/VA, withdraw, convert, P2P send, crypto withdraw, history
- **Spend:** virtual cards (issue/freeze/limits/PIN/3DS/top-up), bills, gift-card buy+sell+orders, USD receive + simulate inbound, checkout sessions
- **More:** KYC (live camera ID + selfie), security (PIN/TOTP/biometrics), savings, referrals, business, ops, support, settings
- **Markets:** live mid-market prices from `GET /v1/markets/rates` (ops rates board)
- **CMS:** every screen string is `t("mobile.*")` and editable in Admin → Mobile CMS

## Native deps (EAS)

Installed and wired:

- `react-native-mmkv` (kv cache; AsyncStorage fallback in Expo Go)
- `expo-image`, `expo-camera`, `expo-image-picker`
- `react-native-qrcode-svg`
- `expo-screen-capture`

`app.config.js` reads `EXPO_PUBLIC_EAS_PROJECT_ID` / `EAS_PROJECT_ID` after `eas init`.

## Install (local)

Mobile stays **outside** the pnpm workspace.

```bash
cd apps/mobile
npm install --legacy-peer-deps --no-workspaces
npx expo start
```

Set `EXPO_PUBLIC_API_URL` (default `http://localhost:3001`) and `EXPO_PUBLIC_WEB_URL` (default `http://localhost:3000`) so CMS strings and remote media sync from `GET /api/mobile/content`.

## Partners

- `PARTNERS_MODE=live` by default; missing keys fail closed
- Gift-card buy/sell → Reloadly + Cardtonic (unavailable if keys missing)
- Cards → Lithic (controls/PIN/3DS UI ready; unavailable without `LITHIC_API_KEY`)

## Store builds

See [`/workspace/docs/mobile-store-submission.md`](../../docs/mobile-store-submission.md).

```bash
eas init   # writes real projectId; export EXPO_PUBLIC_EAS_PROJECT_ID
eas build --profile production --platform all
eas submit --profile production --platform all
```

Replace Apple/Play credentials and `google-services.json` before submit.

`pnpm lint` typechecks and enforces `react/jsx-no-literals` as **error** (CMS/`t()` only).
