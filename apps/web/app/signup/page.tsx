"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { DEFAULT_COUNTRY, saveCountry, type CountryChoice } from "@/lib/country";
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
import { PhoneCountrySelect } from "@/components/auth/PhoneCountrySelect";
import { StatusMessage } from "@/components/ui";
import { t } from "@/lib/cms/ui-strings";

function strength(password: string) {
  let score = 0;
  if (password.length >= 10) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  if (password.length >= 14) score += 1;
  if (score <= 1) return { label: "Weak", width: "25%", color: "var(--down)" };
  if (score === 2) return { label: "Fair", width: "50%", color: "var(--warn, #c47b00)" };
  if (score === 3) return { label: "Good", width: "75%", color: "var(--up)" };
  return { label: "Strong", width: "100%", color: "var(--up)" };
}

export default function SignupPage() {
  const router = useRouter();
  const [country, setCountry] = useState<CountryChoice>(DEFAULT_COUNTRY);
  const [mode, setMode] = useState<"email" | "phone">("email");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [referral, setReferral] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const supabaseOn = isSupabaseAuthEnabled();
  const meter = strength(password);

  async function finishSession(accessToken: string, refreshToken: string | undefined, userId: string | null) {
    if (userId) saveUserId(userId);
    saveTokens(accessToken, refreshToken);
    if (referral.trim() && userId) {
      try {
        await api.applyReferral({ refereeUserId: userId, code: referral.trim() });
      } catch {
        /* signup still succeeds if a code is unknown */
      }
    }
    router.push("/signup/verify");
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) {
      setError("Enter your email address");
      return;
    }
    if (!phone || phone.length < 8) {
      setError("Enter a valid phone number");
      return;
    }
    setPending(true);
    setError(null);
    try {
      saveCountry(country);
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
        await finishSession(accessToken, refreshToken, linked.userId);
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
      await finishSession(
        session.accessToken,
        session.refreshToken,
        userIdFromAccessToken(session.accessToken),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed");
    } finally {
      setPending(false);
    }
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
            {t("auth.signup.lead")}
          </p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          {(["GH", "NG"] as CountryChoice[]).map((c) => (
            <button
              key={c}
              type="button"
              className={country === c ? "btn btn-primary" : "btn btn-ghost"}
              onClick={() => setCountry(c)}
            >
              {c === "GH" ? "Ghana" : "Nigeria"}
            </button>
          ))}
        </div>
        <div className="seg" style={{ justifySelf: "start" }}>
          <button type="button" className={mode === "email" ? "on" : undefined} onClick={() => setMode("email")}>
            Email
          </button>
          <button type="button" className={mode === "phone" ? "on" : undefined} onClick={() => setMode("phone")}>
            Phone
          </button>
        </div>
        <label className="f" style={{ order: mode === "email" ? 0 : 1 }}>
          Email address
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="f">
          Phone number
          <PhoneCountrySelect
            id="phone"
            name="phone"
            homeCountry={country}
            value={phone}
            onChange={setPhone}
            required
          />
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
          <span className="hint">At least 10 characters, one number and one symbol.</span>
        </label>
        {password ? (
          <div className="row" style={{ gap: 6 }}>
            <div className="bar" style={{ flex: 1 }}>
              <i style={{ width: meter.width, background: meter.color }} />
            </div>
            <span className="small">{meter.label}</span>
          </div>
        ) : null}
        <label className="f">
          Referral code <span className="hint">(optional)</span>
          <input
            placeholder="e.g. AMA25"
            value={referral}
            onChange={(e) => setReferral(e.target.value)}
          />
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
