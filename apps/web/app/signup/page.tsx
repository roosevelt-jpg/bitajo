"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { loadCountry } from "@/lib/country";
import {
  api,
  deviceFingerprint,
  saveUserId,
  userIdFromAccessToken,
} from "@/lib/api";

export default function SignupPage() {
  const router = useRouter();
  const [country, setCountry] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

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
      const session = await api.signup({
        email,
        phone,
        password,
        countryCode: country,
        deviceFingerprint: deviceFingerprint(),
      });
      const userId = userIdFromAccessToken(session.accessToken);
      if (userId) saveUserId(userId);
      window.localStorage.setItem("bitajo_access_token", session.accessToken);
      router.push("/home");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed");
    } finally {
      setPending(false);
    }
  }

  if (!country) return null;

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
        <h1 style={{ margin: 0, fontSize: "1.45rem" }}>Create your account</h1>
        <p className="muted" style={{ margin: 0 }}>
          Country locked to {country}. MFA (TOTP) enrolls after signup.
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
          <label htmlFor="phone">Phone</label>
          <input id="phone" required value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            minLength={10}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error ? <p style={{ color: "var(--danger)", margin: 0 }}>{error}</p> : null}
        <button className="btn" type="submit" disabled={pending}>
          {pending ? "Creating…" : "Continue"}
        </button>
        <p className="muted" style={{ margin: 0, fontSize: "0.9rem" }}>
          Already on Bitajo? <Link href="/login">Sign in</Link>
        </p>
      </form>
    </main>
  );
}
