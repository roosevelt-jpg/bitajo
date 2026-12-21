"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { api, saveTokens, saveUserId } from "@/lib/api";
import { collectDeviceTelemetry } from "@/lib/device-telemetry";
import { isFirebaseAuthEnabled, signInWithPassword } from "@/lib/firebase";
import { StatusMessage } from "@/components/ui";

function PairForm() {
  const search = useSearchParams();
  const id = search.get("id") ?? "";
  const secret = search.get("s") ?? "";
  const purpose = search.get("p") === "signup" ? "signup" : "login";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const signupHref = `/signup?pairId=${encodeURIComponent(id)}&pairSecret=${encodeURIComponent(secret)}`;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      if (!id || !secret) throw new Error("This pairing link is incomplete");
      if (!isFirebaseAuthEnabled()) throw new Error("Sign-in is not configured");
      const cred = await signInWithPassword({ email, password });
      const idToken = await cred.user.getIdToken();
      const telemetry = collectDeviceTelemetry();
      const linked = await api.ensureFirebaseUser({
        idToken,
        ...telemetry,
        platform: "web-pair",
      });
      saveUserId(linked.userId);
      saveTokens(idToken, cred.user.refreshToken, true);
      await api.completePairing({
        id,
        secret,
        userId: linked.userId,
        idToken,
        refreshToken: cred.user.refreshToken,
      });
      setOk("This computer is now signed in. You can return to the other screen.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete pairing");
    } finally {
      setPending(false);
    }
  }

  if (purpose === "signup") {
    return (
      <AuthShell>
        <div className="formbox">
          <h2>Finish signup on this phone</h2>
          <p className="muted">
            Create the account here so this device is registered, then the computer that showed the QR code signs in.
          </p>
          <Link className="btn btn-primary" href={signupHref}>
            Continue signup
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <form className="formbox" onSubmit={onSubmit}>
        <div>
          <h2>Approve login</h2>
          <p className="muted" style={{ marginTop: 6 }}>
            Sign in on this phone to register the device and unlock the computer.
          </p>
        </div>
        <label className="f">
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="f">
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
        {ok ? <StatusMessage kind="ok">{ok}</StatusMessage> : null}
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? "Confirming…" : "Confirm on this phone"}
        </button>
      </form>
    </AuthShell>
  );
}

export default function PairPage() {
  return (
    <Suspense fallback={<AuthShell><p className="muted">Loading…</p></AuthShell>}>
      <PairForm />
    </Suspense>
  );
}
