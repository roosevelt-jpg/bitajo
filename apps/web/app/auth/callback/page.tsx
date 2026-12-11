"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { StatusMessage } from "@/components/ui";
import {
  getSupabaseBrowserClient,
  isSupabaseAuthEnabled,
} from "@/lib/supabase";

function readAuthParams() {
  if (typeof window === "undefined") {
    return { error: null as string | null, code: null as string | null };
  }
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const query = new URLSearchParams(window.location.search);
  const error =
    hash.get("error_description") ||
    hash.get("error") ||
    query.get("error_description") ||
    query.get("error");
  const code = query.get("code");
  return {
    error: error ? decodeURIComponent(error.replace(/\+/g, " ")) : null,
    code,
  };
}

/**
 * Handles Supabase confirm / magic-link returns on the production host.
 * Accepts PKCE `?code=` and legacy hash tokens; surfaces otp_expired etc.
 */
export default function AuthCallbackPage() {
  const router = useRouter();
  const [message, setMessage] = useState("Confirming your email…");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (!isSupabaseAuthEnabled()) {
        if (!cancelled) {
          setError("Auth is not configured on this host.");
          setMessage("Unable to confirm");
        }
        return;
      }

      const { error: urlError, code } = readAuthParams();
      if (urlError) {
        if (!cancelled) {
          setError(urlError);
          setMessage("Confirmation failed");
        }
        return;
      }

      try {
        const supabase = getSupabaseBrowserClient();
        if (code) {
          const { error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) throw exchangeError;
        } else {
          // Hash tokens: client detectSessionInUrl + getSession
          await supabase.auth.getSession();
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (cancelled) return;

        if (session) {
          setMessage("Email confirmed. Redirecting…");
          router.replace("/login?confirmed=1");
          return;
        }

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
