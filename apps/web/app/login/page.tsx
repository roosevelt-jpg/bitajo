"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    window.localStorage.setItem(
      "bitajo_session_stub",
      JSON.stringify({ email, at: Date.now() }),
    );
    router.push("/home");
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
          <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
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
          <input id="totp" inputMode="numeric" value={totp} onChange={(e) => setTotp(e.target.value)} />
        </div>
        <button className="btn" type="submit">
          Sign in
        </button>
        <p className="muted" style={{ margin: 0, fontSize: "0.9rem" }}>
          New to Bitajo? <Link href="/country">Create an account</Link>
        </p>
      </form>
    </main>
  );
}
