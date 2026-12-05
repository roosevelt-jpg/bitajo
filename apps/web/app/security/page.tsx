"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, loadUserId } from "@/lib/api";
import { LoadingBlock, PageHeader, StatusMessage, SuccessMark } from "@/components/ui";

function SecurityInner() {
  const router = useRouter();
  const params = useSearchParams();
  const onboard = params.get("onboard") === "1";
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [secret, setSecret] = useState<string | null>(null);
  const [otpauth, setOtpauth] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
    if (!loadUserId()) router.replace("/login");
  }, [router]);

  async function enroll() {
    const userId = loadUserId();
    if (!userId) return;
    setPending(true);
    setError(null);
    try {
      const res = await api.enrollTotp(userId);
      setSecret(res.secret);
      setOtpauth(res.otpauth);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Enroll failed");
    } finally {
      setPending(false);
    }
  }

  async function confirm() {
    const userId = loadUserId();
    if (!userId) return;
    setPending(true);
    setError(null);
    try {
      await api.confirmTotp(userId, code);
      setEnabled(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Confirm failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise stack">
        <PageHeader
          title="Security"
          subtitle="Mandatory TOTP MFA shell — add Bitajo to your authenticator app."
          country={country}
        />

        {enabled ? (
          <div className="panel stack">
            <SuccessMark label="Authenticator enabled" />
            <p className="muted" style={{ textAlign: "center", margin: 0 }}>
              Withdrawals and new devices will require a step-up code.
            </p>
            {onboard ? (
              <button className="btn btn-block" type="button" onClick={() => router.push("/kyc")}>
                Continue to KYC
              </button>
            ) : null}
          </div>
        ) : (
          <div className="panel stack">
            <p className="muted" style={{ margin: 0 }}>
              Primary MFA is TOTP. SMS is fallback-only and not used in this shell.
            </p>
            {!secret ? (
              <button className="btn" type="button" disabled={pending} onClick={() => void enroll()}>
                {pending ? "Generating…" : "Enroll authenticator"}
              </button>
            ) : (
              <>
                <div className="field">
                  <label htmlFor="secret">Secret (dev display — encrypt via KMS in prod)</label>
                  <input id="secret" readOnly value={secret} aria-describedby="otpauth-hint" />
                </div>
                <p
                  id="otpauth-hint"
                  className="muted"
                  style={{ margin: 0, fontSize: "0.85rem", wordBreak: "break-all" }}
                >
                  {otpauth}
                </p>
                <div className="field">
                  <label htmlFor="code">Enter 6-digit code</label>
                  <input
                    id="code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                </div>
                <button
                  className="btn"
                  type="button"
                  disabled={pending || code.length < 6}
                  onClick={() => void confirm()}
                >
                  {pending ? "Confirming…" : "Confirm and enable"}
                </button>
              </>
            )}
            {onboard && !enabled ? (
              <button className="btn btn-ghost" type="button" onClick={() => router.push("/home")}>
                Skip for now
              </button>
            ) : null}
          </div>
        )}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </main>
  );
}

export default function SecurityPage() {
  return (
    <Suspense fallback={<main className="shell"><LoadingBlock label="Loading security…" /></main>}>
      <SecurityInner />
    </Suspense>
  );
}
