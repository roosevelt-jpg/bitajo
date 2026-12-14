# Firebase Authentication (Sawa)

Customer sign-in for **web** and **mobile** uses Firebase Auth. The Nest API verifies Firebase ID tokens and fail-closes when config is missing. There is no silent fallback to mock users or password sessions.

Admin CMS stays on `OPS_API_KEY` / `OPS_STAFF_KEYS`. Never put the Admin SDK JSON or private key in git, `NEXT_PUBLIC_*`, or `EXPO_PUBLIC_*`.

## Runtime behavior

| Surface | Config present | Config absent |
|---|---|---|
| Web `/login` `/signup` `/forgot` | Firebase email/password, then `POST /v1/auth/firebase/ensure` | Clear error naming the missing `NEXT_PUBLIC_FIREBASE_*` vars |
| Mobile login/signup/forgot | Same Firebase path | Clear error naming `EXPO_PUBLIC_FIREBASE_*` |
| API `POST /auth/login` `/signup` | `400` — use Firebase client sign-in | `503` — Firebase Auth is not configured |
| API `POST /auth/refresh` | Legacy wallet refresh still works | `503` |
| API protected routes | Wallet JWT **or** verified Firebase ID token | Firebase-looking tokens get `503`; other tokens `401` |

After client sign-in, the app sends `Authorization: Bearer <Firebase ID token>`. First login/signup must call `POST /v1/auth/firebase/ensure` so the API can create or link the wallet `User` (`firebaseUid`).

## Env names (values from Firebase Console — do not invent)

### Vercel (`apps/web`)

Public client config (Project settings → Your apps → SDK setup):

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` (optional for Auth)
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` (optional for Auth)
- `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` (optional)
- `NEXT_PUBLIC_SITE_URL` — production origin, e.g. `https://sawamoney.com`
- `NEXT_PUBLIC_API_URL` — public Nest API origin
- `DATABASE_URL` — existing Prisma/Postgres

Vercel does **not** need `FIREBASE_PRIVATE_KEY`. ID token verification runs on the API host.

### API host (AWS / Compose — not Vercel)

- `FIREBASE_PROJECT_ID` — required to verify ID tokens
- `FIREBASE_CLIENT_EMAIL` — Admin SDK; preferred with the private key
- `FIREBASE_PRIVATE_KEY` — Admin SDK PEM; `\n` escapes are accepted
- Optional: `GOOGLE_APPLICATION_CREDENTIALS` pointing at a host-only JSON file (never commit the file)
- Keep `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` for any remaining wallet JWTs
- `DATABASE_URL`

If only `FIREBASE_PROJECT_ID` is set, the API still verifies tokens against Google JWKS. Admin email + private key enable `firebase-admin` verification with revocation checks.

### Mobile (EAS / Expo)

- `EXPO_PUBLIC_FIREBASE_API_KEY`
- `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
- `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `EXPO_PUBLIC_FIREBASE_APP_ID`
- `EXPO_PUBLIC_API_URL`

## Firebase Console

1. Authentication → Sign-in method → enable **Email/Password**.
2. Authentication → Settings → Authorized domains: production host (`sawamoney.com`), Vercel preview hosts, and localhost for local dev.
3. Authentication → Templates: set the sender name to **Sawa**.
4. Project settings → Service accounts: generate a key only for the API host secret store. Do not download it into the repo.

## Database

```bash
pnpm --filter @bitajo/db migrate:deploy
```

Includes `20261214150000_firebase_auth` (`User.firebaseUid`).
