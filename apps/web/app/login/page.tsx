"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useState } from "react";
import { api, saveTokens, saveUserId } from "@/lib/api";
import {
  firebaseAuthConfigError,
  googleSignInError,
  isFirebaseAuthEnabled,
  signInWithPassword,
} from "@/lib/firebase";
import { AuthShell } from "@/components/auth/AuthShell";
import { GoogleContinue } from "@/components/auth/GoogleContinue";
import { QrAuthGate } from "@/components/auth/QrAuthGate";
import { StatusMessage } from "@/components/ui";
import { t } from "@/lib/cms/ui-strings";
import { collectDeviceTelemetry } from "@/lib/device-telemetry";

function LoginForm() {
  const router = useRouter();
  const search = useSearchParams();
  const confirmed = search.get("confirmed") === "1";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
  const [challengeCode, setChallengeCode] = useState("");
  const [needsStepUp, setNeedsStepUp] = useState<"totp" | "email" | null>(null);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [pendingToken, setPendingToken] = useState<{
    idToken: string;
    refreshToken: string;
  } | null>(null);
  const firebaseOn = isFirebaseAuthEnabled();
  const [browser, setBrowser] = useState(false);

  const finishEnsure = useCallback(async (idToken: string, refreshToken: string) => {
    try {
      const linked = await api.ensureFirebaseUser({
        idToken,
        ...collectDeviceTelemetry(),
        platform: "web",
        totpCode: totp || undefined,
        challengeCode: challengeCode || undefined,
      });
      saveUserId(linked.userId);
      saveTokens(idToken, refreshToken, remember);
      router.push("/home");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Login failed";
      if (/phone and countryCode/i.test(message)) {
        window.sessionStorage.setItem("sawa_google_id_token", idToken);
        window.sessionStorage.setItem("sawa_google_refresh", refreshToken);
        router.push("/signup/complete");
        return;
      }
      if (/authenticator code/i.test(message)) {
        setNeedsStepUp("totp");
        setPendingToken({ idToken, refreshToken });
        setError(message);
        return;
      }
      if (/verification code/i.test(message) || /New device|IP change/i.test(message)) {
        setNeedsStepUp("email");
        setPendingToken({ idToken, refreshToken });
        setError(message);
        return;
      }
      throw err;
    }
  }, [challengeCode, remember, router, totp]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      if (!firebaseOn) {
        throw new Error(firebaseAuthConfigError());
      }
      if (pendingToken && needsStepUp) {
        await finishEnsure(pendingToken.idToken, pendingToken.refreshToken);
        return;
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
      await finishEnsure(idToken, cred.user.refreshToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setPending(false);
    }
  }

  const onGoogle = useCallback(
    async (idToken: string, refreshToken: string) => {
      setPending(true);
      setError(null);
      try {
        if (!firebaseOn) throw new Error(firebaseAuthConfigError());
        await finishEnsure(idToken, refreshToken);
      } catch (err) {
        setError(googleSignInError(err));
      } finally {
        setPending(false);
      }
    },
    [firebaseOn, finishEnsure],
  );

  const onGoogleError = useCallback((message: string) => {
    setPending(false);
    setError(message);
  }, []);

  if (!browser) {
    return (
      <AuthShell>
        <QrAuthGate
          purpose="login"
          onBrowser={() => setBrowser(true)}
          onGoogle={onGoogle}
          onGoogleError={onGoogleError}
          googlePending={pending}
        />
        {error ? (
          <div className="formbox">
            <StatusMessage kind="error">{error}</StatusMessage>
          </div>
        ) : null}
      </AuthShell>
    );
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
        {!needsStepUp ? (
          <>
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
          </>
        ) : null}
        {needsStepUp === "totp" ? (
          <label className="f">
            Authenticator code
            <input
              id="totp"
              name="totp"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={totp}
              onChange={(e) => setTotp(e.target.value)}
              required
            />
          </label>
        ) : null}
        {needsStepUp === "email" ? (
          <label className="f">
            Email verification code
            <input
              id="challenge"
              name="challenge"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={challengeCode}
              onChange={(e) => setChallengeCode(e.target.value)}
              required
            />
          </label>
        ) : null}
        {!firebaseOn ? (
          <StatusMessage kind="error">{firebaseAuthConfigError()}</StatusMessage>
        ) : null}
        {!needsStepUp ? (
          <label className="check">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Keep me logged in on this device
          </label>
        ) : null}
        {confirmed && !error ? (
          <StatusMessage kind="ok">
            Email confirmed. Sign in to continue.
          </StatusMessage>
        ) : null}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
        <button className="btn btn-primary btn-block" type="submit" disabled={pending}>
          {pending ? "Signing in…" : needsStepUp ? "Verify and continue" : t("auth.login.submit")}
        </button>
        {!needsStepUp ? (
          <>
            <div className="row" style={{ gap: 10 }}>
              <div className="divider" style={{ flex: 1, margin: 0 }} />
              <span className="small muted">or</span>
              <div className="divider" style={{ flex: 1, margin: 0 }} />
            </div>
            <GoogleContinue disabled={pending} onCredential={onGoogle} onError={onGoogleError} />
            <p className="small muted" style={{ textAlign: "center" }}>
              {t("auth.login.new")}{" "}
              <Link href="/signup">{t("auth.login.create")}</Link>
            </p>
          </>
        ) : null}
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
