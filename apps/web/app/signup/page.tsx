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
import { StatusMessage } from "@/components/ui";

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
        platform: "web",
      });
      const userId = userIdFromAccessToken(session.accessToken);
      if (userId) saveUserId(userId);
      window.localStorage.setItem("bitajo_access_token", session.accessToken);
      router.push("/security?onboard=1");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed");
    } finally {
      setPending(false);
    }
  }

  if (!country) {
    return (
      <main className="shell" style={{ padding: "2rem 0" }}>
        <p className="muted">Preparing signup…</p>
      </main>
    );
  }

  return (
    <main className="shell" style={{ padding: "1.5rem 0" }}>
      <p className="brand" style={{ fontSize: "1.45rem" }}>
        Bitajo
      </p>
      <form
        className="rise panel stack"
        onSubmit={onSubmit}
        style={{ marginTop: "1.75rem" }}
        aria-labelledby="signup-title"
      >
        <h1 id="signup-title" style={{ margin: 0, fontSize: "1.4rem" }}>
          Create your account
        </h1>
        <p className="muted" style={{ margin: 0 }}>
          Country locked to {country}. Next: enable authenticator MFA.
        </p>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="phone">Phone</label>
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
        <div className="field">
          <label htmlFor="password">Password (min 10 characters)</label>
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
        </div>
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
        <button className="btn btn-block" type="submit" disabled={pending}>
          {pending ? "Creating…" : "Continue"}
        </button>
        <p className="muted" style={{ margin: 0, fontSize: "0.9rem" }}>
          Already on Bitajo? <Link href="/login">Sign in</Link>
        </p>
      </form>
    </main>
  );
}
