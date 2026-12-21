"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { api, saveTokens, saveUserId } from "@/lib/api";
import { StatusMessage } from "@/components/ui";
import { GoogleContinue } from "@/components/auth/GoogleContinue";
import { isAppScreenPreview } from "@/lib/app-screen-preview";

export function QrAuthGate({
  purpose,
  onBrowser,
  onGoogle,
  onGoogleError,
  googlePending,
}: {
  purpose: "signup" | "login";
  onBrowser: () => void;
  onGoogle: (idToken: string, refreshToken: string) => Promise<void>;
  onGoogleError: (message: string) => void;
  googlePending?: boolean;
}) {
  const [qr, setQr] = useState<string | null>(null);
  const [pair, setPair] = useState<{ id: string; secret: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("Waiting for your phone…");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        if (isAppScreenPreview()) {
          const origin = window.location.origin;
          const data = await QRCode.toDataURL(`${origin}/signup`, { margin: 1, width: 196 });
          if (!cancelled) {
            setQr(data);
            setStatus("Scan with the Sawa app, or open the link on your phone.");
          }
          return;
        }
        const started = await api.startPairing(purpose);
        if (cancelled) return;
        setPair({ id: started.id, secret: started.secret });
        const origin = window.location.origin;
        const url = `${origin}/pair?id=${encodeURIComponent(started.id)}&s=${encodeURIComponent(started.secret)}&p=${purpose}`;
        const data = await QRCode.toDataURL(url, { margin: 1, width: 196 });
        if (!cancelled) setQr(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not start QR pairing");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [purpose]);

  useEffect(() => {
    if (!pair) return;
    const t = window.setInterval(() => {
      void api
        .pollPairing(pair.id, pair.secret)
        .then((res) => {
          if (res.status === "ready" && res.idToken) {
            if (res.userId) saveUserId(res.userId);
            saveTokens(res.idToken, res.refreshToken ?? undefined, true);
            window.location.href = purpose === "signup" ? "/signup/verify" : "/home";
          } else {
            setStatus("Scan with the Sawa app, or open the link on your phone.");
          }
        })
        .catch((err) => setError(err instanceof Error ? err.message : "Pairing failed"));
    }, 2000);
    return () => window.clearInterval(t);
  }, [pair, purpose]);

  return (
    <div className="formbox">
      <div>
        <h2>{purpose === "signup" ? "Sign up on your phone" : "Log in with your phone"}</h2>
        <p className="muted" style={{ marginTop: 6 }}>
          Scan this code to register the device. If Sawa is already installed, the app opens directly.
        </p>
      </div>
      <div className="qr-box">
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt="QR code for phone signup or login" />
        ) : (
          <p className="muted">Preparing QR…</p>
        )}
        <p className="small muted">{status}</p>
      </div>
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      <button type="button" className="btn btn-ghost" onClick={onBrowser}>
        Continue in this browser
      </button>
      <GoogleContinue
        disabled={googlePending}
        onCredential={onGoogle}
        onError={onGoogleError}
      />
      <p className="small muted" style={{ textAlign: "center" }}>
        {purpose === "signup" ? (
          <>
            Already have an account? <Link href="/login">Log in</Link>
          </>
        ) : (
          <>
            New here? <Link href="/signup">Create account</Link>
          </>
        )}
      </p>
    </div>
  );
}
