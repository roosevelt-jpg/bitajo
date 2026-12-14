# BITAJO mobile app: build brief for the Cursor agent

Give this file to Cursor together with the `bitajo-mobile/` folder. `index.html` is the clickable design of all 67 screens (open it in a browser and use the screen list on the left). `assets/bitajo.css` holds the design tokens and component styles. `assets/bitajo.js` holds the icon set and the logo.

**Dependency:** the app talks to the BITAJO backend and CMS built from the web brief (`CURSOR_CMS_BRIEF.md` in the web package). Build the web backend first, or at least its auth, wallet, pricing and CMS APIs. The mobile app never has its own database for content.

---

## 0. Your job

Build the BITAJO iOS and Android app to match `index.html` screen by screen. **No user-facing copy or image is hardcoded in screens.** All text comes from CMS strings, all images from the CMS media library, and both are editable from the existing admin panel at any time, without an app store release. The prototype's text and images ship inside the app as **bundled defaults**, so the app works on first launch and offline, and admin edits replace them as soon as the app syncs.

## 1. Stack (use unless the repo already has one)

- Expo (latest SDK) + React Native + TypeScript, Expo Router for navigation
- TanStack Query for server data, Zustand for small local state
- Styling: NativeWind or a typed theme object built from the tokens in `bitajo.css` (light and dark)
- Fonts: Manrope (600, 700, 800) and Inter (400 to 700) via `expo-font`
- Icons: port the SVG paths from `bitajo.js` (`P` object) into a `<Icon name>` component with `react-native-svg`. Keep the same names.
- `expo-local-authentication` (Face ID / fingerprint), `expo-secure-store` (tokens, PIN flag), `expo-camera` (QR scan, ID capture), `expo-image` (cached images), `expo-notifications` (push), `expo-clipboard`, `expo-sharing`, `react-native-mmkv` (content cache), Reanimated + Gesture Handler (bottom sheets)
- Sentry for crashes, EAS Build and EAS Update for releases

## 2. Design system

- Port tokens exactly: `--brand #2433ff`, `--lime #d6ff3c`, `--ink #0b0d17`, `--surface`, `--surface2`, `--line`, `--muted`, `--up`, `--down`, `--warn` and their `-soft` versions, with dark values from the `light-dark()` pairs.
- Radii 14 and 22, pills 999. 44pt minimum touch targets. Tabular numbers for money.
- Components to build once and reuse: `Screen` (safe area + header), `Header` (back, title, right action), `TabBar` (5 tabs with centre action button), `Button` variants (primary, lime, ghost, white, danger), `AmountBox`, `AssetSelect`, `Keypad`, `PinDots`, `OtpInput`, `BottomSheet`, `Card` (default, soft, brand), `ListItem`, `Pill`, `Coin`, `Avatar`, `Tile` (quick action), `Chips`, `Segmented`, `Switch`, `ProgressBar`, `Timeline`, `ReceiptStub` (perforated ticket), `VirtualCard` (with frozen state), `QRCode` (real QR from `react-native-qrcode-svg`), `Banner`, `EmptyState`, `Toast`.

## 3. Screen map (prototype id → route)

| Group | Screens (prototype `#id` → route) |
|---|---|
| Start | `splash` → `/`, `intro-1..3` → `/onboarding`, `welcome` → `/welcome` |
| Auth and KYC | `signup`, `otp`, `create-pin`, `biometrics`, `notif-permission`, `profile-setup`, `kyc-intro`, `kyc-bvn`, `kyc-id`, `kyc-selfie`, `kyc-pending`, `login`, `pin-unlock`, `forgot` → `/(auth)/<id>` |
| Tabs | `home` → `/(tabs)/home`, `wallets` → `/(tabs)/wallets`, `actions` (centre sheet), `cards` → `/(tabs)/cards`, `profile` → `/(tabs)/me` |
| Home | `more`, `notifications` |
| Wallets | `asset` → `/asset/[symbol]`, `markets` |
| Trade | `buy`, `buy-review`, `sell`, `swap`, `success` (shared result screen with params) |
| Send and receive | `send`, `send-tag`, `send-bank`, `send-crypto`, `scan`, `add-money`, `receive` → `/receive/[symbol]`, `deposit-ngn`, `usd-account` |
| Cards | `card-create`, `card-fund`, `card-settings` → `/cards/[id]/...` |
| Gift cards and bills | `giftcards`, `giftcard-sell` → `/giftcards/[brand]`, `giftcard-status` → `/giftcards/trade/[id]`, `bills`, `airtime`, `electricity` (same pattern for data, TV, betting, internet) |
| Savings and links | `savings`, `vault` → `/savings/[id]`, `vault-new`, `paylinks`, `paylink-new` |
| History | `history`, `receipt` → `/receipt/[ref]` |
| Account | `personal`, `security`, `banks`, `notif-settings`, `referrals`, `support`, `legal`, `maintenance`, `offline` |

Every money action ends with the **PIN bottom sheet** (with Face ID option), then the shared `success` screen or a status screen, then a receipt.

## 4. CMS-driven content (must-follow)

### 4.1 What admins can edit for the app
Add a **"Mobile app" group** under *Website content* in the admin panel, using the same models as the web brief plus three small ones:

| Content | Model | Notes |
|---|---|---|
| Every piece of copy in the app | `UiString` with keys `mobile.<screen>.<element>` (e.g. `mobile.home.greeting`, `mobile.sell.cta`, `mobile.kyc.bvn.helper`) | Seed every string from `index.html` |
| Every image and illustration | `MediaAsset` with keys `mobile.<screen>.<name>` (e.g. `mobile.intro.1.visual`, `mobile.kyc.selfie.frame`, `mobile.empty.history`) plus shared `coin.*`, `giftcard.*`, `biller.*`, `card.visual.*`, `logo.*` | Same replace / versions / reset-to-default rules as the web brief |
| Onboarding slides | `MobileOnboardingSlide { id, order, titleKey/title, body, imageId, visible }` | Admin can add, reorder or hide slides |
| Home quick actions and "More" grid | `MobileQuickAction { id, placement: home \| more \| actionsSheet, label, iconKey, route, order, visible, minAppVersion }` | Route must be one of the app's known routes; admin picks from a list |
| Home and in-app banners | `Banner` (from web brief) with placements `mobile.home`, `mobile.cards`, `mobile.giftcards` | Schedule and audience targeting |
| App config | `AppConfig` singleton: `minSupportedVersion`, `latestVersion`, `forceUpdateMessage`, `maintenanceMode`, `maintenanceMessage`, `featureFlags` (buy, sell, swap, cards, giftcards, bills, savings, paylinks), `supportHours`, store URLs | Drives the `maintenance` screen and hides disabled features |
| Gift card brands, billers, asset display, FAQ, legal docs | Existing web models | Shared between web and app |

Admin screens: *Mobile strings* (searchable by screen, with a phone-frame preview of the screen being edited), *Onboarding slides*, *Quick actions*, *App config*, plus the shared Media library and Banners.

### Card designs (virtual card art)
The realistic virtual card is one component (`VirtualCard`) driven by a `CardDesign` collection, so admin can change card art at any time: `CardDesign { key, name, finish: gradient | metal | image, backgroundImageId?, gradient?, textColor, chipStyle, showWatermark, default, active, order }`. Seed the five prototype finishes (Aurora, Cobalt, Metal, Lime, Pearl). Card number, expiry and CVV come from the card issuer API only, shown on the flipped side after biometric or PIN check, and are never stored in the CMS.

### 4.2 Content API (add to the web backend)
- `GET /api/mobile/content?locale=en&since=<hash>` → `{ hash, strings, media: { key: {url, width, height, alt, blurhash} }, onboarding, quickActions, banners, giftCards, billers, assets, legal, faq, config }`
- Returns `304` when `since` matches the current hash. The hash changes on any publish that affects mobile content.
- Publish in admin bumps the hash so apps pick up changes on the next foreground (or via a silent push `content-updated`).

### 4.3 In the app
- **Bundled defaults:** a build script exports the seeded content (`/api/mobile/content` from a fresh seed) to `src/content/defaults.json` and copies the seeded images into `assets/defaults/`. These ship in the binary.
- **Sync:** on launch and on every return to foreground, fetch content with the stored hash. Save the result in MMKV. Prefetch new images with `expo-image`.
- **Read order:** cached CMS value → bundled default → key name (dev only, and log a warning). The app never shows a blank label or a broken image.
- **Helpers:** `t('mobile.sell.cta', { amount })` for strings with placeholders, `<CmsImage k="mobile.intro.1.visual" />` for images, `useQuickActions('home')`, `useBanner('mobile.home')`, `useAppConfig()`.
- **No hardcoded copy:** an ESLint rule (`react/jsx-no-literals` or a custom rule) fails the build if a literal string appears in JSX under `app/` or `src/screens/`.

### 4.4 Live data is not CMS content
Balances, rates, fees, limits, gift card rates, transactions, card details and KYC status come from the backend APIs, never from strings. CMS strings can wrap them with placeholders, e.g. `"1 {asset} = {rate}"`.

## 5. Behaviour details from the prototype

- Quotes show a 30-second countdown and refresh automatically. The confirm button re-quotes if the quote has expired.
- Amount inputs: Max, 25/50/75% chips, balance hint, error state for "more than balance" and "below minimum".
- Send to bank resolves the account name before the button enables. Send by @tag shows verified name and avatar.
- Receive: network selector changes the address and warning text; the copy button gives haptic feedback and a toast.
- Cards: tap Details needs Face ID, shows the number for 30 seconds, and blocks screenshots on that screen (`expo-screen-capture`).
- KYC camera screens: frame overlay, auto-capture when the document is detected (or manual), retake option, upload progress.
- PIN: 6 digits, 5 wrong tries locks for 30 minutes, Face ID fallback when enabled.
- Lock the app after 2 minutes in the background (PIN unlock screen). Hide balances option masks amounts.
- Empty, loading (skeletons) and error states for every list and data screen. `offline` screen when there is no network; queued nothing, so money actions are blocked offline.
- Push notification types: deposit received, payout complete, payout failed, gift card approved or rejected, KYC result, login from new device, price alert, card charge. Tapping one deep-links to the related screen (`bitajo://receipt/BTJ-...`).
- Deep links and universal links for pay links (`bitajo.me/...`), referral links and receipts.

## 6. Security

- Tokens in SecureStore, short-lived access token with refresh, device binding on login, certificate pinning for the API host.
- Jailbreak/root detection warns and blocks card details.
- All money actions require PIN or biometrics, and the server re-checks.
- No sensitive data in logs, analytics or crash reports.

## 7. Seeding and admin for mobile (backend tasks)

- Extend the web seed script: add every `mobile.*` string and image, the 3 onboarding slides, home quick actions (Buy, Sell, Send, Swap, Gift cards, Bills, Save, More), "More" grid (12 items) and actions sheet (6 items), and a default `AppConfig`.
- Same rules as the web brief: idempotent seed, never overwrite admin edits, `defaultValue`/`defaultUrl` kept for reset, seeded images can't be deleted.

## 8. Acceptance checklist

- [ ] All 67 prototype screens exist and match the design at 390×844 and on a small Android (360×800), light and dark.
- [ ] Changing any `mobile.*` string or image in admin and publishing shows up in the app on next foreground, without a store release.
- [ ] Reset to default in admin restores the original text or image in the app.
- [ ] Fresh install with no network shows bundled defaults, never blank text or broken images.
- [ ] Hiding a quick action, onboarding slide or feature flag in admin removes it from the app.
- [ ] Setting `minSupportedVersion` above the installed version shows the update screen; maintenance mode shows the maintenance message.
- [ ] Lint fails on hardcoded JSX strings.
- [ ] PIN sheet, Face ID, auto-lock, screenshot block on card details all work on iOS and Android.

## 9. Order of work

1. Theme, fonts, icons, base components.
2. Content layer: defaults export, sync, `t()`, `CmsImage`, hooks.
3. Navigation shell: tabs, stacks, PIN sheet, success screen.
4. Start, auth, PIN, biometrics, KYC flows.
5. Home, wallets, asset, markets.
6. Buy, sell, swap; send and receive; USD account.
7. Cards, gift cards, bills, savings, pay links.
8. History, receipts, notifications, account and support.
9. Push, deep links, app config (update and maintenance), offline.
10. QA against section 8, then EAS builds for TestFlight and Play internal testing.
