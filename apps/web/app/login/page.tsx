"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import {
  api,
  deviceFingerprint,
  saveTokens,
  saveUserId,
  userIdFromAccessToken,
} from "@/lib/api";
import {
  isSupabaseAuthEnabled,
  signInWithPassword,
} from "@/lib/supabase";
import { AuthShell } from "@/components/auth/AuthShell";
import { StatusMessage } from "@/components/ui";
import { t } from "@/lib/cms/ui-strings";

function LoginForm() {
  const router = useRouter();
  const search = useSearchParams();
  const confirmed = search.get("confirmed") === "1";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
  const [remember, setRemember] = useState(true);
  const [socialNote, setSocialNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const supabaseOn = isSupabaseAuthEnabled();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      if (supabaseOn) {
        const data = await signInWithPassword({ email, password });
        const accessToken = data.session?.access_token;
        const refreshToken = data.session?.refresh_token;
        if (!accessToken) {
          throw new Error("No session returned — confirm your email if required");
        }
        const linked = await api.ensureSupabaseUser({
          accessToken,
          deviceFingerprint: deviceFingerprint(),
        });
        saveUserId(linked.userId);
        saveTokens(accessToken, refreshToken, remember);
        router.push("/home");
        return;
      }

      const session = await api.login({
        email,
        password,
        deviceFingerprint: deviceFingerprint(),
        totpCode: totp || undefined,
      });
      const userId = userIdFromAccessToken(session.accessToken);
      if (userId) saveUserId(userId);
      saveTokens(session.accessToken, session.refreshToken, remember);
      router.push("/home");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthShell>
      <form className="formbox" onSubmit={onSubmit} aria-labelledby="login-title">
        <div>
          <h2 id="login-title">{t("auth.login.title")}</h2>
          <p className="muted" style={{ marginTop: 6 }}>
            {t("auth.login.lead")}
          </p>
        </div>
        <label className="f">
          Email or phone
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="f">
          <span className="row between">
            Password
            <Link href="/forgot" className="small">
              {t("auth.login.forgot")}
            </Link>
          </span>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {!supabaseOn ? (
          <label className="f">
            Authenticator code <span className="hint">(if enabled)</span>
            <input
              id="totp"
              name="totp"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={totp}
              onChange={(e) => setTotp(e.target.value)}
            />
          </label>
        ) : null}
        <label className="check">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Keep me logged in on this device
        </label>
        {confirmed && !error ? (
          <StatusMessage kind="ok">
            Email confirmed. Sign in to continue.
          </StatusMessage>
        ) : null}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
        <button className="btn btn-primary btn-block" style={{ minHeight: 52 }} type="submit" disabled={pending}>
          {pending ? "Signing in…" : t("auth.login.submit")}
        </button>
        <div className="row" style={{ gap: 10 }}>
          <div className="divider" style={{ flex: 1, margin: 0 }} />
          <span className="small muted">or</span>
          <div className="divider" style={{ flex: 1, margin: 0 }} />
        </div>
        <button type="button" className="btn btn-ghost btn-block" onClick={() => setSocialNote("Google sign-in is not connected yet. Use email and password.")}>
          Continue with Google
        </button>
        <button type="button" className="btn btn-ghost btn-block" onClick={() => setSocialNote("Apple sign-in is not connected yet. Use email and password.")}>
          Continue with Apple
        </button>
        {socialNote ? <StatusMessage kind="info">{socialNote}</StatusMessage> : null}
        <p className="small muted" style={{ textAlign: "center" }}>
          {t("auth.login.new")}{" "}
          <Link href="/signup">{t("auth.login.create")}</Link>
        </p>
      </form>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <AuthShell>
          <div className="formbox">
            <p className="muted">Loading…</p>
          </div>
        </AuthShell>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
