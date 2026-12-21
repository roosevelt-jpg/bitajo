"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, saveTokens, saveUserId } from "@/lib/api";
import { collectDeviceTelemetry } from "@/lib/device-telemetry";
import { AuthShell } from "@/components/auth/AuthShell";
import { StatusMessage } from "@/components/ui";
import { saveCountry } from "@/lib/country";
import { clearReferralCode, loadReferralCode } from "@/lib/referral";

export default function CompleteSignupPage() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [phoneClaimToken, setPhoneClaimToken] = useState<string | null>(null);
  const [otpPreview, setOtpPreview] = useState<string | null>(null);
  const [countryCode, setCountryCode] = useState<"GH" | "NG">("GH");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function sendOtp() {
    setPending(true);
    setError(null);
    try {
      const res = await api.sendPhoneOtp({ phone: phone.trim() });
      setOtpPreview(res.otpPreview ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send OTP");
    } finally {
      setPending(false);
    }
  }

  async function confirmOtp() {
    setPending(true);
    setError(null);
    try {
      const res = await api.confirmPhoneOtp({ phone: phone.trim(), otp });
      setPhoneClaimToken(res.phoneClaimToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : "OTP failed");
    } finally {
      setPending(false);
    }
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const idToken = window.sessionStorage.getItem("sawa_google_id_token");
      const refresh = window.sessionStorage.getItem("sawa_google_refresh");
      if (!idToken || !refresh) {
        router.replace("/login");
        return;
      }
      if (!phoneClaimToken) {
        throw new Error("Verify your phone with OTP first");
      }
      const linked = await api.ensureFirebaseUser({
        idToken,
        ...collectDeviceTelemetry(),
        platform: "web",
        phone: phone.trim(),
        countryCode,
        phoneClaimToken,
      });
      saveUserId(linked.userId);
      saveTokens(idToken, refresh, true);
      saveCountry(countryCode);
      const ref = loadReferralCode();
      if (ref && linked.userId) {
        try {
          await api.applyReferral({ refereeUserId: linked.userId, code: ref });
          clearReferralCode();
        } catch {
          /* invite still optional */
        }
      }
      window.sessionStorage.removeItem("sawa_google_id_token");
      window.sessionStorage.removeItem("sawa_google_refresh");
      router.push("/home");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not finish signup");
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthShell>
      <form className="formbox" onSubmit={(e) => void onSubmit(e)}>
        <div>
          <h2>Finish your Google account</h2>
        </div>
        <label className="f">
          Country
          <select
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value as "GH" | "NG")}
          >
            <option value="GH">Ghana</option>
            <option value="NG">Nigeria</option>
          </select>
        </label>
        <label className="f">
          Phone
          <input
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              setPhoneClaimToken(null);
            }}
            placeholder={countryCode === "GH" ? "+233…" : "+234…"}
            required
          />
        </label>
        <div className="row" style={{ gap: 8 }}>
          <button
            className="btn btn-ghost"
            type="button"
            disabled={pending || phone.length < 8}
            onClick={() => void sendOtp()}
          >
            Send OTP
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
              onClick={() => void confirmOtp()}
            >
              Verify
            </button>
          </div>
        </label>
        {phoneClaimToken ? <StatusMessage kind="ok">Phone verified</StatusMessage> : null}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
        <button
          className="btn btn-primary btn-block"
          type="submit"
          disabled={pending || !phoneClaimToken}
        >
          {pending ? "Saving…" : "Continue"}
        </button>
        <p className="small muted" style={{ textAlign: "center" }}>
          <Link href="/login">Back</Link>
        </p>
      </form>
    </AuthShell>
  );
}
