"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import {
  api,
  deviceFingerprint,
  saveTokens,
  saveUserId,
} from "@/lib/api";
import {
  firebaseAuthConfigError,
  isFirebaseAuthEnabled,
  signInWithPassword,
} from "@/lib/firebase";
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
  const firebaseOn = isFirebaseAuthEnabled();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      if (!firebaseOn) {
        throw new Error(firebaseAuthConfigError());
      }
      const cred = await signInWithPassword({ email, password });
      const idToken = await cred.user.getIdToken();
      if (!idToken) {
        throw new Error("No Firebase ID token returned — confirm your email if required");
      }
      if (!cred.user.emailVerified) {
        try {
          await api.requestEmailVerification(idToken);
        } catch (sendErr) {
          setError(
            sendErr instanceof Error
              ? sendErr.message
              : "Could not send the confirmation email",
          );
          return;
        }
      }
      const linked = await api.ensureFirebaseUser({
        idToken,
        deviceFingerprint: deviceFingerprint(),
        platform: "web",
      });
      saveUserId(linked.userId);
      saveTokens(idToken, cred.user.refreshToken, remember);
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
        {!firebaseOn ? (
          <StatusMessage kind="error">{firebaseAuthConfigError()}</StatusMessage>
        ) : null}
        {firebaseOn ? null : (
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
        )}
        <label className="check">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Keep me logged in on this device
        </label>
        {confirmed && !error ? (
          <StatusMessage kind="ok">
            Email confirmed. Sign in to continue.
          </StatusMessage>
        ) : null}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
        <button className="btn btn-primary btn-block" type="submit" disabled={pending}>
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
