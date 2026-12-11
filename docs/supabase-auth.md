# Supabase Auth — Bitajo branding & production redirects

Customer signup uses Supabase email confirmation. **Code alone cannot rename the sender** or rewrite hosted templates — do the dashboard steps below. After deploy, confirm emails must open on production, not `localhost`.

## Code already ships

| Piece | Behavior |
|---|---|
| `NEXT_PUBLIC_SITE_URL` / `SITE_URL` | Canonical origin (`https://bitajo.myflynai.com`) |
| `signUp` / magic link | `emailRedirectTo` → `{SITE}/auth/callback` |
| `/auth/callback` | Handles PKCE `?code=` and hash errors (`otp_expired`, etc.) |

Set on **Vercel → Project → Settings → Environment Variables** (Production + Preview as needed):

```text
NEXT_PUBLIC_SITE_URL=https://bitajo.myflynai.com
```

Redeploy after saving. Local `.env` may keep `http://localhost:3000` for local-only testing.

---

## User steps — Auth URL Configuration (required for redirects)

In [Supabase Dashboard](https://supabase.com/dashboard) → your Bitajo project:

1. Open **Authentication** → **URL Configuration** (under Configuration).
2. **Site URL** — set to production (not localhost):
   ```text
   https://bitajo.myflynai.com
   ```
3. **Redirect URLs** — add every allowed callback (wildcards OK). Include at least:
   ```text
   https://bitajo.myflynai.com/**
   https://bitajo.myflynai.com/auth/callback
   https://*.vercel.app/**
   ```
   Add any other custom domains you use.
4. **Do not** leave Site URL as `http://localhost:3000` for a live project. Localhost may appear in Redirect URLs for local dev only — never as the sole / production Site URL.
5. Save.

Without this, confirm links keep sending users to `localhost:3000/#error=…otp_expired`.

---

## User steps — Email branding (“Supabase Auth” → “Bitajo”)

### A. Sender display name (SMTP)

1. **Project Settings** → **Authentication** → **SMTP Settings**  
   (or **Authentication** → **Emails** → SMTP, depending on dashboard layout).
2. Enable **Custom SMTP** when you have a provider (Resend, SendGrid, AWS SES, etc.).
3. Set:
   - **Sender name:** `Bitajo`
   - **Sender email:** a domain you control (e.g. `noreply@yourdomain.com`)
4. Save and send a test signup.

If you stay on the default Supabase mailer, the From name often stays **“Supabase Auth”** — custom SMTP is the reliable fix for sender name.

### B. Email templates (remove “powered by Supabase”)

1. Open **Authentication** → **Email Templates**.
2. For **Confirm signup** (and optionally **Magic Link**, **Reset password**, **Change email**):
   - **Subject:** e.g. `Confirm your Bitajo email`
   - **Body:** replace default copy; remove or rewrite the footer that says the app is “powered by Supabase”.
   - Keep the confirm link variable Supabase provides (e.g. `{{ .ConfirmationURL }}`).
3. Save each template.

Example confirm body (adjust tone as needed):

```html
<h2>Confirm your Bitajo email</h2>
<p>Follow the link below to confirm this address and finish signing up.</p>
<p><a href="{{ .ConfirmationURL }}">Confirm email address</a></p>
<p>If you did not create a Bitajo account, you can ignore this email.</p>
```

---

## Verify

1. Sign up on `https://bitajo.myflynai.com/signup` with a fresh email.
2. Inbox: From **Bitajo** (or your SMTP address), subject/body without Supabase marketing footer.
3. Click confirm → lands on `https://bitajo.myflynai.com/auth/callback` (then login), **not** `localhost:3000`.
4. Phone country picker shows **flag images** (not NG/GH letter circles) on Windows.
