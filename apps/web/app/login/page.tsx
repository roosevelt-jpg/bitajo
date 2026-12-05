"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  api,
  deviceFingerprint,
  saveUserId,
  userIdFromAccessToken,
} from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      const session = await api.login({
        email,
        password,
        deviceFingerprint: deviceFingerprint(),
        totpCode: totp || undefined,
      });
      const userId = userIdFromAccessToken(session.accessToken);
      if (userId) saveUserId(userId);
      window.localStorage.setItem("bitajo_access_token", session.accessToken);
      router.push("/home");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="shell" style={{ padding: "2.5rem 0" }}>
      <p className="brand" style={{ fontSize: "1.5rem" }}>
        Bitajo
      </p>
      <form
        className="rise panel"
        onSubmit={onSubmit}
        style={{ marginTop: "2rem", maxWidth: 440, display: "grid", gap: "1rem" }}
      >
        <h1 style={{ margin: 0, fontSize: "1.45rem" }}>Welcome back</h1>
        <p className="muted" style={{ margin: 0 }}>
          Device binding and TOTP step-up are enforced by the API.
        </p>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="totp">Authenticator code (if enabled)</label>
          <input
            id="totp"
            inputMode="numeric"
            value={totp}
            onChange={(e) => setTotp(e.target.value)}
          />
        </div>
        {error ? <p style={{ color: "var(--danger)", margin: 0 }}>{error}</p> : null}
        <button className="btn" type="submit" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </button>
        <p className="muted" style={{ margin: 0, fontSize: "0.9rem" }}>
          New to Bitajo? <Link href="/country">Create an account</Link>
        </p>
      </form>
    </main>
  );
}
