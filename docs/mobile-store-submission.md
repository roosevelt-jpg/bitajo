# Sawa mobile — App Store & Play Store submission checklist

App code + EAS config live under `/workspace/apps/mobile`. This checklist is what remains **outside the repo** (credentials / console setup).

## Before first build

1. Create an [Expo](https://expo.dev) account / org `sawa`.
2. `cd apps/mobile && npx expo install && eas login && eas init`
3. Replace placeholders:
   - `app.json` → `extra.eas.projectId`, `updates.url`
   - `eas.json` → iOS `ascAppId` / Apple ID / Team ID
   - `google-services.json` → real Firebase/FCM Android file
   - Play service account JSON at `apps/mobile/secrets/play-service-account.json` (gitignored)
4. Confirm production API + CMS web origin in `eas.json` env:
   - `EXPO_PUBLIC_API_URL=https://api.sawamoney.com`
   - `EXPO_PUBLIC_WEB_URL=https://sawamoney.com` (feeds `GET /api/mobile/content` strings + remote media)
5. Public legal pages ship in the web app — confirm they resolve in production:
   - Privacy: `https://sawamoney.com/privacy`
   - Terms: `https://sawamoney.com/terms`
   - Cookies: `https://sawamoney.com/cookies`
   - Acceptable use: `https://sawamoney.com/acceptable-use`
   - Hub: `https://sawamoney.com/legal`  
   Index: [`privacy-policy.md`](./privacy-policy.md).

## Build

```bash
cd apps/mobile
eas build --profile production --platform android
eas build --profile production --platform ios
```

Android produces an **AAB**; iOS an **IPA** via EAS.

## Play Store

- [ ] Create app `app.bitajo.mobile`
- [ ] Store listing: title **Sawa**, short + full description (NG+GH wallet)
- [ ] Screenshots (phone): Home, Deposit, Cards, KYC, Security
- [ ] Feature graphic + icon (use `assets/icon.png`)
- [ ] Content rating questionnaire
- [ ] Data safety form (account, financial, device IDs, biometrics — see privacy draft)
- [ ] Target audience 18+
- [ ] Upload AAB to internal testing → promote to production when ready
- [ ] `eas submit --platform android --profile production` (needs service account)

## App Store

- [ ] Create App ID `app.bitajo.mobile` + App Store Connect app
- [ ] Privacy nutrition labels aligned with privacy draft
- [ ] Export compliance: **uses non-exempt encryption = No** (set in app.json)
- [ ] Screenshots for 6.7" and 6.1" iPhones
- [ ] Age rating 17+ / financial
- [ ] Review notes: demo account + live API (rails unavailable until host keys exist)
- [ ] `eas submit --platform ios --profile production`

## In-app surface (shipped — web feature parity)

Tabs: Home · Move · Spend · More  

- **Auth:** signup NG/GH, login+TOTP, SecureStore, device fingerprint, biometrics, push  
- **Move:** deposit/VA, withdraw, convert, P2P send, crypto out, history  
- **Spend:** cards (issue/freeze/limits/PIN/3DS/top-up), bills, gift buy+sell+orders, USD receive+simulate, checkout  
- **More:** KYC, security, savings (pause/resume/run/unlock), referrals (apply), business (orgs/KYB/keys/webhooks), ops staff, support, settings (country)

## Honest limits

- Store **submission** requires Apple/Google developer accounts and real EAS/Firebase credentials.
- Live partner keys are required on the API host. Missing keys show unavailable states, never mock catalogs.
- Lithic ACS is mock-capable until live keys; NGN↔GHS cross-hold remains out of MVP.
