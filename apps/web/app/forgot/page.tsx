"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { StatusMessage } from "@/components/ui";
import { t } from "@/lib/cms/ui-strings";
import {
  firebaseAuthConfigError,
  isFirebaseAuthEnabled,
  sendFirebasePasswordReset,
} from "@/lib/firebase";

export default function ForgotPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const firebaseOn = isFirebaseAuthEnabled();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      if (!firebaseOn) {
        throw new Error(firebaseAuthConfigError());
      }
      await sendFirebasePasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthShell>
      <form className="formbox" onSubmit={onSubmit}>
        <Link href="/login" className="backlink">
          ← Back to log in
        </Link>
        <div>
          <h2>{t("auth.forgot.title")}</h2>
          <p className="muted" style={{ marginTop: 6 }}>
            {t("auth.forgot.lead")}
          </p>
        </div>
        <label className="f">
          Email address
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </label>
        {!firebaseOn ? (
          <StatusMessage kind="error">{firebaseAuthConfigError()}</StatusMessage>
        ) : null}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
        {sent ? (
          <StatusMessage kind="ok">
            If an account exists for {email}, a reset email is on the way.
          </StatusMessage>
        ) : null}
        <button className="btn btn-primary btn-block" style={{ minHeight: 52 }} type="submit" disabled={pending || !firebaseOn}>
          {pending ? "Sending…" : t("auth.forgot.submit")}
        </button>
      </form>
    </AuthShell>
  );
}
