# Bitajo mobile (Expo)

Expo Router scaffold toward store-ready builds for NG + GH.

## Screens

Login (password + biometric unlock), home balances, deposit, convert, withdraw, cards, bills, history.

## Local install

Mobile is **outside** the pnpm workspace (avoids React type conflicts with web).

```bash
cd apps/mobile
npx expo install
# or: npm install --ignore-scripts
npx expo start
```

Set `EXPO_PUBLIC_API_URL` (default `http://localhost:3001`).

## Store / EAS

- `eas.json` — development / preview / production profiles
- `app.json` — bundle IDs, Face ID / biometric permissions, notification plugin
- Replace `extra.eas.projectId` + `updates.url` with the real EAS project
- Replace `google-services.json` before Android production FCM
- Replace `submit.production.ios.ascAppId` before App Store submit

```bash
npm i -g eas-cli
eas login
eas build --profile preview --platform android
```

## Push + biometrics

- `lib/push.ts` — permission + Expo push token (EAS projectId) + listeners in `_layout`
- `lib/biometrics.ts` + `lib/secure-session.ts` — Face ID / fingerprint unlock of SecureStore session
