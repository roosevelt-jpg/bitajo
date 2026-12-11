"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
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

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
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
        saveTokens(accessToken, refreshToken);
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
      saveTokens(session.accessToken, session.refreshToken);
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
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
        <button className="btn btn-primary btn-block" style={{ minHeight: 52 }} type="submit" disabled={pending}>
          {pending ? "Signing in…" : t("auth.login.submit")}
        </button>
        <p className="small muted" style={{ textAlign: "center" }}>
          {t("auth.login.new")}{" "}
          <Link href="/country">{t("auth.login.create")}</Link>
        </p>
      </form>
    </AuthShell>
  );
}
