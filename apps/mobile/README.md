# Bitajo mobile (Expo)

Native shell for iOS/Android covering login + home balances against the same JWT API as web.

```bash
cd apps/mobile
pnpm install   # or npm install
EXPO_PUBLIC_API_URL=http://localhost:3001 pnpm start
```

Auth uses `Authorization: Bearer` like web. Screens: login, home balances, deposit (simulate), convert, withdraw (PIN), cards, bills, history.
