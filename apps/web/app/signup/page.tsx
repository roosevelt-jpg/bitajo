"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { loadCountry } from "@/lib/country";
import {
  api,
  deviceFingerprint,
  saveTokens,
  saveUserId,
  userIdFromAccessToken,
} from "@/lib/api";
import {
  isSupabaseAuthEnabled,
  signUpWithPassword,
} from "@/lib/supabase";
import { AuthShell } from "@/components/auth/AuthShell";
import { StatusMessage } from "@/components/ui";
import { t } from "@/lib/cms/ui-strings";

export default function SignupPage() {
  const router = useRouter();
  const [country, setCountry] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const supabaseOn = isSupabaseAuthEnabled();

  useEffect(() => {
    const c = loadCountry();
    if (!c) {
      router.replace("/country");
      return;
    }
    setCountry(c);
    setPhone(c === "NG" ? "+234" : "+233");
  }, [router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!country) return;
    setPending(true);
    setError(null);
    try {
      if (supabaseOn) {
        const data = await signUpWithPassword({ email, password });
        const accessToken = data.session?.access_token;
        const refreshToken = data.session?.refresh_token;
        if (!accessToken) {
          throw new Error(
            "Check your email to confirm the account, then sign in",
          );
        }
        const linked = await api.ensureSupabaseUser({
          accessToken,
          deviceFingerprint: deviceFingerprint(),
          phone,
          countryCode: country,
          platform: "web",
        });
        saveUserId(linked.userId);
        saveTokens(accessToken, refreshToken);
        router.push("/signup/verify");
        return;
      }

      const session = await api.signup({
        email,
        phone,
        password,
        countryCode: country,
        deviceFingerprint: deviceFingerprint(),
        platform: "web",
      });
      const userId = userIdFromAccessToken(session.accessToken);
      if (userId) saveUserId(userId);
      saveTokens(session.accessToken, session.refreshToken);
      router.push("/signup/verify");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed");
    } finally {
      setPending(false);
    }
  }

  if (!country) {
    return (
      <AuthShell>
        <div className="formbox">
          <p className="muted">Preparing signup…</p>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <form className="formbox" onSubmit={onSubmit} aria-labelledby="signup-title">
        <div className="progress">
          <i style={{ width: "15%" }} />
        </div>
        <div>
          <h2 id="signup-title">{t("auth.signup.title")}</h2>
          <p className="muted" style={{ marginTop: 6 }}>
            {t("auth.signup.lead")} Country locked to {country}.
          </p>
        </div>
        <label className="f">
          Email address
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="f">
          Phone number
          <div className="inputgrp">
            <span className="addon">{country === "NG" ? "NG +234" : "GH +233"}</span>
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
        </label>
        <label className="f">
          Password
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <span className="hint">At least 10 characters.</span>
        </label>
        <label className="check">
          <input type="checkbox" required /> I agree to the{" "}
          <Link href="/legal/terms">Terms</Link> and{" "}
          <Link href="/legal/privacy">Privacy policy</Link>.
        </label>
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
        <button className="btn btn-primary btn-block" style={{ minHeight: 52 }} type="submit" disabled={pending}>
          {pending ? "Creating…" : t("auth.signup.submit")}
        </button>
        <p className="small muted" style={{ textAlign: "center" }}>
          {t("auth.signup.haveAccount")} <Link href="/login">{t("auth.signup.login")}</Link>
        </p>
      </form>
    </AuthShell>
  );
}
