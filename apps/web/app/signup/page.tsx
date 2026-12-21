"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DEFAULT_COUNTRY, saveCountry, type CountryChoice } from "@/lib/country";
import { api, saveTokens, saveUserId } from "@/lib/api";
import {
  firebaseAuthConfigError,
  isFirebaseAuthEnabled,
  signUpWithPassword,
} from "@/lib/firebase";
import { AuthShell } from "@/components/auth/AuthShell";
import { GoogleContinue } from "@/components/auth/GoogleContinue";
import { QrAuthGate } from "@/components/auth/QrAuthGate";
import { collectDeviceTelemetry } from "@/lib/device-telemetry";
import { PhoneCountrySelect } from "@/components/auth/PhoneCountrySelect";
import { StatusMessage } from "@/components/ui";
import { t } from "@/lib/cms/ui-strings";
import {
  clearReferralCode,
  loadReferralCode,
  saveReferralCode,
} from "@/lib/referral";
import { isAppScreenPreview, markAppScreenEmbed } from "@/lib/app-screen-preview";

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

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [country, setCountry] = useState<CountryChoice>(DEFAULT_COUNTRY);
  const [mode, setMode] = useState<"email" | "phone">("email");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [referral, setReferral] = useState("");
  const [otp, setOtp] = useState("");
  const [phoneClaimToken, setPhoneClaimToken] = useState<string | null>(null);
  const [otpPreview, setOtpPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const firebaseOn = isFirebaseAuthEnabled();
  const meter = strength(password);
  const pairId = searchParams.get("pairId") ?? "";
  const pairSecret = searchParams.get("pairSecret") ?? "";
  const [browser, setBrowser] = useState(Boolean(pairId && pairSecret));

  useEffect(() => {
    if (isAppScreenPreview()) markAppScreenEmbed();
    const fromQuery = searchParams.get("ref")?.trim() ?? "";
    if (fromQuery) {
      saveReferralCode(fromQuery);
      setReferral(fromQuery);
      return;
    }
    const stored = loadReferralCode();
    if (stored) setReferral(stored);
  }, [searchParams]);

  async function finishSession(
    accessToken: string,
    refreshToken: string | undefined,
    userId: string | null,
    mailFailed = false,
  ) {
    if (userId) saveUserId(userId);
    saveTokens(accessToken, refreshToken);
    const code = referral.trim() || loadReferralCode() || "";
    if (pairId && pairSecret && userId) {
      try {
        await api.completePairing({
          id: pairId,
          secret: pairSecret,
          userId,
          idToken: accessToken,
          refreshToken,
        });
      } catch {
        /* desktop pairing is best-effort after phone signup */
      }
    }
    if (code && userId) {
      try {
        await api.applyReferral({ refereeUserId: userId, code });
        clearReferralCode();
      } catch {
        /* signup still succeeds if a code is unknown */
      }
    }
    router.push(mailFailed ? "/signup/verify?mail=failed" : "/signup/verify");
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
    if (!phoneClaimToken) {
      setError("Verify your phone with OTP first");
      return;
    }
    setPending(true);
    setError(null);
    try {
      saveCountry(country);
      if (!firebaseOn) {
        throw new Error(firebaseAuthConfigError());
      }
      const cred = await signUpWithPassword({ email, password });
      const idToken = await cred.user.getIdToken();
      if (!idToken) {
        throw new Error(
          "Check your email to confirm the account, then sign in",
        );
      }
      let mailFailed = false;
      try {
        await api.requestEmailVerification(idToken);
      } catch {
        mailFailed = true;
      }
      const linked = await api.ensureFirebaseUser({
        idToken,
        ...collectDeviceTelemetry(),
        phone,
        countryCode: country,
        phoneClaimToken,
        platform: "web",
      });
      await finishSession(idToken, cred.user.refreshToken, linked.userId, mailFailed);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed");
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
        try {
          const linked = await api.ensureFirebaseUser({
            idToken,
            ...collectDeviceTelemetry(),
            platform: "web",
          });
          saveUserId(linked.userId);
          saveTokens(idToken, refreshToken, true);
          router.push("/home");
          return;
        } catch (err) {
          const message = err instanceof Error ? err.message : "";
          if (!/phone and countryCode/i.test(message)) throw err;
        }
        window.sessionStorage.setItem("sawa_google_id_token", idToken);
        window.sessionStorage.setItem("sawa_google_refresh", refreshToken);
        router.push("/signup/complete");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Google sign-in failed");
      } finally {
        setPending(false);
      }
    },
    [firebaseOn, router],
  );

  const onGoogleError = useCallback((message: string) => {
    setPending(false);
    setError(message);
  }, []);

  if (!browser) {
    return (
      <AuthShell>
        <QrAuthGate
          purpose="signup"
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
      <form className="formbox" onSubmit={onSubmit} aria-labelledby="signup-title">
        <div>
          <h2 id="signup-title">{t("auth.signup.title")}</h2>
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
            onChange={(v) => {
              setPhone(v);
              setPhoneClaimToken(null);
            }}
            required
          />
        </label>
        <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
          <button
            className="btn btn-ghost"
            type="button"
            disabled={pending || phone.length < 8}
            onClick={() => {
              void (async () => {
                setPending(true);
                setError(null);
                try {
                  const res = await api.sendPhoneOtp({
                    phone,
                    email: email.trim() || undefined,
                  });
                  setOtpPreview(res.otpPreview ?? null);
                } catch (err) {
                  setError(err instanceof Error ? err.message : "OTP send failed");
                } finally {
                  setPending(false);
                }
              })();
            }}
          >
            Send phone OTP
          </button>
          {otpPreview && process.env.NODE_ENV !== "production" ? (
            <span className="small muted">Code {otpPreview}</span>
          ) : null}
        </div>
        <label className="f">
          Phone OTP
          <div className="row" style={{ gap: 8 }}>
            <input
              inputMode="numeric"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="6-digit code"
            />
            <button
              className="btn btn-ghost"
              type="button"
              disabled={pending || otp.length < 4}
              onClick={() => {
                void (async () => {
                  setPending(true);
                  setError(null);
                  try {
                    const res = await api.confirmPhoneOtp({ phone, otp });
                    setPhoneClaimToken(res.phoneClaimToken);
                  } catch (err) {
                    setError(err instanceof Error ? err.message : "OTP failed");
                  } finally {
                    setPending(false);
                  }
                })();
              }}
            >
              Verify phone
            </button>
          </div>
        </label>
        {phoneClaimToken ? <StatusMessage kind="ok">Phone verified</StatusMessage> : null}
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
          <input type="checkbox" required />
          <span>
            I agree to the <Link href="/legal/terms">Terms</Link> and{" "}
            <Link href="/legal/privacy">Privacy policy</Link>.
          </span>
        </label>
        {!firebaseOn ? (
          <StatusMessage kind="error">{firebaseAuthConfigError()}</StatusMessage>
        ) : null}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
        <button className="btn btn-primary btn-block" type="submit" disabled={pending}>
          {pending ? "Creating…" : t("auth.signup.submit")}
        </button>
        <div className="row" style={{ gap: 10 }}>
          <div className="divider" style={{ flex: 1, margin: 0 }} />
          <span className="small muted">or</span>
          <div className="divider" style={{ flex: 1, margin: 0 }} />
        </div>
        <GoogleContinue disabled={pending} onCredential={onGoogle} onError={onGoogleError} />
        <p className="small muted" style={{ textAlign: "center" }}>
          {t("auth.signup.haveAccount")} <Link href="/login">{t("auth.signup.login")}</Link>
        </p>
      </form>
    </AuthShell>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<AuthShell><p className="muted">Loading…</p></AuthShell>}>
      <SignupForm />
    </Suspense>
  );
}
