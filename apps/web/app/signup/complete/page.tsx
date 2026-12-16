"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, deviceFingerprint, saveTokens, saveUserId } from "@/lib/api";
import { AuthShell } from "@/components/auth/AuthShell";
import { StatusMessage } from "@/components/ui";

export default function CompleteSignupPage() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [countryCode, setCountryCode] = useState<"GH" | "NG">("GH");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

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
      const linked = await api.ensureFirebaseUser({
        idToken,
        deviceFingerprint: deviceFingerprint(),
        platform: "web",
        phone,
        countryCode,
      });
      saveUserId(linked.userId);
      saveTokens(idToken, refresh, true);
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
      <form className="formbox" onSubmit={onSubmit}>
        <div>
          <h2>Finish your Google account</h2>
          <p className="muted" style={{ marginTop: 6 }}>
            Add your phone and home country so Sawa can open the right wallets.
          </p>
        </div>
        <label className="f">
          Country
          <select value={countryCode} onChange={(e) => setCountryCode(e.target.value as "GH" | "NG")}>
            <option value="GH">Ghana</option>
            <option value="NG">Nigeria</option>
          </select>
        </label>
        <label className="f">
          Phone (E.164)
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={countryCode === "GH" ? "+233…" : "+234…"}
            required
          />
        </label>
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
        <button className="btn btn-primary btn-block" type="submit" disabled={pending}>
          {pending ? "Saving…" : "Continue to Home"}
        </button>
        <p className="small muted" style={{ textAlign: "center" }}>
          <Link href="/login">Back to sign in</Link>
        </p>
      </form>
    </AuthShell>
  );
}
