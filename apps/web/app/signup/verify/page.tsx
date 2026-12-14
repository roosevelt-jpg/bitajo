"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { StatusMessage } from "@/components/ui";
import { api } from "@/lib/api";
import { t } from "@/lib/cms/ui-strings";
import { getFirebaseIdToken } from "@/lib/firebase";

function VerifyForm() {
  const router = useRouter();
  const search = useSearchParams();
  const [pending, setPending] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(
    search.get("mail") === "failed"
      ? "The confirmation email could not be sent. Tap Resend confirmation email."
      : null,
  );
  const [note, setNote] = useState<string | null>(null);

  async function onConfirmed(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    setNote(null);
    try {
      const idToken = await getFirebaseIdToken(true);
      if (!idToken) {
        throw new Error("Sign in, then open the confirmation email again.");
      }
      const { getFirebaseAuth } = await import("@/lib/firebase");
      await getFirebaseAuth().currentUser?.reload();
      if (!getFirebaseAuth().currentUser?.emailVerified) {
        throw new Error(
          "This email is not confirmed yet. Open the confirmation email and tap Confirm email.",
        );
      }
      router.push("/security?onboard=1");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not check this email");
    } finally {
      setPending(false);
    }
  }

  async function onResend() {
    setResending(true);
    setError(null);
    setNote(null);
    try {
      const idToken = await getFirebaseIdToken(true);
      if (!idToken) {
        throw new Error("Sign in again, then resend the confirmation email.");
      }
      const result = await api.requestEmailVerification(idToken);
      setNote(
        result.alreadyVerified
          ? "This email is already confirmed. You can continue."
          : "Confirmation email sent. Check your inbox and spam folder.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not send the confirmation email",
      );
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthShell>
      <form className="formbox" onSubmit={onConfirmed}>
        <div className="progress">
          <i style={{ width: "30%" }} />
        </div>
        <Link href="/signup" className="backlink">
          ← Back
        </Link>
        <div>
          <h2>{t("auth.verify.title")}</h2>
          <p className="muted" style={{ marginTop: 6 }}>
            {t("auth.verify.lead")}
          </p>
        </div>
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
        {note ? <StatusMessage kind="ok">{note}</StatusMessage> : null}
        <button className="btn btn-primary btn-block" type="submit" disabled={pending}>
          {pending ? "Checking…" : t("auth.verify.submit")}
        </button>
        <button
          className="btn btn-ghost btn-block"
          type="button"
          onClick={() => void onResend()}
          disabled={resending}
        >
          {resending ? "Sending…" : t("auth.verify.resend")}
        </button>
        <p className="small muted" style={{ textAlign: "center" }}>
          Already confirmed? <Link href="/login">Sign in</Link>
        </p>
      </form>
    </AuthShell>
  );
}

export default function VerifyPage() {
  return (
    <Suspense>
      <VerifyForm />
    </Suspense>
  );
}
