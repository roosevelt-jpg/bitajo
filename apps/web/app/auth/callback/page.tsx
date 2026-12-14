"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { StatusMessage } from "@/components/ui";
import {
  applyFirebaseEmailAction,
  firebaseAuthConfigError,
  isFirebaseAuthEnabled,
} from "@/lib/firebase";

function readAuthParams() {
  if (typeof window === "undefined") {
    return {
      error: null as string | null,
      oobCode: null as string | null,
      mode: null as string | null,
    };
  }
  const query = new URLSearchParams(window.location.search);
  const error = query.get("error_description") || query.get("error");
  return {
    error: error ? decodeURIComponent(error.replace(/\+/g, " ")) : null,
    oobCode: query.get("oobCode"),
    mode: query.get("mode"),
  };
}

/**
 * Handles Firebase email-action returns (verifyEmail / recover).
 */
export default function AuthCallbackPage() {
  const router = useRouter();
  const [message, setMessage] = useState("Confirming your email…");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (!isFirebaseAuthEnabled()) {
        if (!cancelled) {
          setError(firebaseAuthConfigError());
          setMessage("Unable to confirm");
        }
        return;
      }

      const { error: urlError, oobCode, mode } = readAuthParams();
      if (urlError) {
        if (!cancelled) {
          setError(urlError);
          setMessage("Confirmation failed");
        }
        return;
      }

      try {
        if (oobCode && (mode === "verifyEmail" || mode === "recoverEmail" || !mode)) {
          await applyFirebaseEmailAction(oobCode);
        }

        if (cancelled) return;
        setMessage("Email confirmed. You can sign in.");
        router.replace("/login?confirmed=1");
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Confirmation failed");
        setMessage("Confirmation failed");
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <AuthShell>
      <div className="formbox">
        <h2>{message}</h2>
        {error ? (
          <>
            <StatusMessage kind="error">{error}</StatusMessage>
            <p className="muted" style={{ marginTop: 12 }}>
              Request a new confirmation from signup, or{" "}
              <Link href="/login">sign in</Link> if the account is already
              active.
            </p>
          </>
        ) : (
          <p className="muted" style={{ marginTop: 8 }}>
            Hang tight — finishing the secure redirect.
          </p>
        )}
      </div>
    </AuthShell>
  );
}
