"use client";

import { useEffect } from "react";
import {
  finishGoogleRedirect,
  googleSignInError,
  isFirebaseAuthEnabled,
  signInWithGoogle,
} from "@/lib/firebase";

export function GoogleContinue({
  disabled,
  onCredential,
  onError,
}: {
  disabled?: boolean;
  onCredential: (idToken: string, refreshToken: string) => Promise<void>;
  onError: (message: string) => void;
}) {
  useEffect(() => {
    if (!isFirebaseAuthEnabled()) return;
    let cancelled = false;
    void finishGoogleRedirect()
      .then(async (cred) => {
        if (cancelled || !cred) return;
        const idToken = await cred.user.getIdToken();
        if (!idToken) throw new Error("Google sign-in did not return a token");
        await onCredential(idToken, cred.user.refreshToken);
      })
      .catch((err) => {
        if (!cancelled) onError(googleSignInError(err));
      });
    return () => {
      cancelled = true;
    };
  }, [onCredential, onError]);

  return (
    <button
      type="button"
      className="btn btn-ghost btn-block"
      disabled={disabled}
      onClick={() => {
        void (async () => {
          try {
            const cred = await signInWithGoogle();
            const idToken = await cred.user.getIdToken();
            if (!idToken) throw new Error("Google sign-in did not return a token");
            await onCredential(idToken, cred.user.refreshToken);
          } catch (err) {
            onError(googleSignInError(err));
          }
        })();
      }}
    >
      Continue with Google
    </button>
  );
}
