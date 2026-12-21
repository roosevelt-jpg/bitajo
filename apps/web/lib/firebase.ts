/**
 * Browser Firebase Auth client for customer login/signup.
 * Fail-closed without the public NEXT_PUBLIC_FIREBASE_* config.
 * Do not put Admin SDK secrets in this file or in NEXT_PUBLIC_* vars.
 */

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  browserLocalPersistence,
  setPersistence,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  applyActionCode,
  onAuthStateChanged,
  type Auth,
  type User,
  type UserCredential,
} from "firebase/auth";

let app: FirebaseApp | null = null;
let auth: Auth | null = null;

function readPublicConfig() {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim();
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim();
  const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim();
  const messagingSenderId =
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim();
  const measurementId = process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID?.trim();
  return {
    apiKey,
    authDomain,
    projectId,
    appId,
    storageBucket,
    messagingSenderId,
    measurementId,
  };
}

export function isFirebaseAuthEnabled(): boolean {
  const c = readPublicConfig();
  return Boolean(c.apiKey && c.authDomain && c.projectId && c.appId);
}

export function firebaseAuthConfigError(): string {
  return "Sign-in is temporarily unavailable. Try again shortly.";
}

export function getFirebaseApp(): FirebaseApp {
  if (!isFirebaseAuthEnabled()) {
    throw new Error(firebaseAuthConfigError());
  }
  if (app) return app;
  const c = readPublicConfig();
  app =
    getApps()[0] ??
    initializeApp({
      apiKey: c.apiKey,
      authDomain: c.authDomain,
      projectId: c.projectId,
      appId: c.appId,
      ...(c.storageBucket ? { storageBucket: c.storageBucket } : {}),
      ...(c.messagingSenderId ? { messagingSenderId: c.messagingSenderId } : {}),
      ...(c.measurementId ? { measurementId: c.measurementId } : {}),
    });
  return app;
}

export function getFirebaseAuth(): Auth {
  if (auth) return auth;
  auth = getAuth(getFirebaseApp());
  void setPersistence(auth, browserLocalPersistence).catch(() => undefined);
  return auth;
}

export async function signUpWithPassword(input: {
  email: string;
  password: string;
}): Promise<UserCredential> {
  const firebaseAuth = getFirebaseAuth();
  return createUserWithEmailAndPassword(
    firebaseAuth,
    input.email,
    input.password,
  );
}

export async function signInWithPassword(input: {
  email: string;
  password: string;
}): Promise<UserCredential> {
  return signInWithEmailAndPassword(
    getFirebaseAuth(),
    input.email,
    input.password,
  );
}

function googleProvider() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  provider.addScope("email");
  provider.addScope("profile");
  return provider;
}

export function googleSignInError(err: unknown): string {
  const code = typeof err === "object" && err && "code" in err ? String((err as { code?: string }).code) : "";
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
    return "Google sign-in was closed before it finished.";
  }
  if (code === "auth/popup-blocked") {
    return "The browser blocked the Google window. Allow pop-ups for this site and try again.";
  }
  if (code === "auth/unauthorized-domain") {
    return "Google sign-in is not allowed on this domain yet.";
  }
  if (code === "auth/operation-not-allowed") {
    return "Google sign-in is not enabled for this app yet.";
  }
  if (code === "auth/account-exists-with-different-credential") {
    return "This email already uses a password. Log in with email and password.";
  }
  if (err instanceof Error && err.message && !err.message.startsWith("Firebase:")) {
    return err.message;
  }
  return "Google sign-in failed. Try again.";
}

export async function signInWithGoogle(): Promise<UserCredential> {
  const firebaseAuth = getFirebaseAuth();
  try {
    return await signInWithPopup(firebaseAuth, googleProvider());
  } catch (err) {
    const code = typeof err === "object" && err && "code" in err ? String((err as { code?: string }).code) : "";
    if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
      await signInWithRedirect(firebaseAuth, googleProvider());
      throw new Error("Redirecting to Google…");
    }
    throw err;
  }
}

export async function finishGoogleRedirect(): Promise<UserCredential | null> {
  if (!isFirebaseAuthEnabled()) return null;
  return getRedirectResult(getFirebaseAuth());
}

export async function sendFirebasePasswordReset(email: string): Promise<void> {
  const { api } = await import("@/lib/api");
  await api.requestPasswordReset(email.trim());
}

export async function applyFirebaseEmailAction(oobCode: string): Promise<void> {
  await applyActionCode(getFirebaseAuth(), oobCode);
}

/** Wait until Firebase restores the persisted session (or confirms signed-out). */
export function waitForFirebaseUser(timeoutMs = 8_000): Promise<User | null> {
  if (!isFirebaseAuthEnabled()) return Promise.resolve(null);
  const firebaseAuth = getFirebaseAuth();
  if (firebaseAuth.currentUser) return Promise.resolve(firebaseAuth.currentUser);

  return new Promise((resolve) => {
    let settled = false;
    const finish = (user: User | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      unsub();
      resolve(user);
    };
    const unsub = onAuthStateChanged(firebaseAuth, (user) => finish(user));
    const timer = setTimeout(() => finish(firebaseAuth.currentUser), timeoutMs);
  });
}

export async function getFirebaseIdToken(
  forceRefresh = false,
): Promise<string | null> {
  if (!isFirebaseAuthEnabled()) return null;
  const user = (await waitForFirebaseUser()) ?? getFirebaseAuth().currentUser;
  if (!user) return null;
  return user.getIdToken(forceRefresh);
}

/** True when a JWT is past exp (with skew). Non-JWTs are treated as not expired. */
export function idTokenExpired(token: string, skewSeconds = 60): boolean {
  try {
    const part = token.split(".")[1];
    if (!part) return true;
    const payload = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/"))) as {
      exp?: number;
    };
    if (typeof payload.exp !== "number") return true;
    return payload.exp * 1000 <= Date.now() + skewSeconds * 1000;
  } catch {
    return true;
  }
}

/**
 * Refresh via Google Secure Token API using the stored Firebase refresh token.
 * Used when Auth.currentUser is unavailable but we still have a refresh token.
 */
export async function refreshFirebaseIdTokenWithRefreshToken(
  refreshToken: string,
): Promise<{ idToken: string; refreshToken: string } | null> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  if (!apiKey || !refreshToken) return null;
  const res = await fetch(
    `https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(refreshToken)}`,
    },
  );
  const data = (await res.json().catch(() => null)) as {
    id_token?: string;
    refresh_token?: string;
  } | null;
  if (!res.ok || !data?.id_token || !data.refresh_token) return null;
  return { idToken: data.id_token, refreshToken: data.refresh_token };
}

export async function signOutFirebase() {
  if (!isFirebaseAuthEnabled()) return;
  await signOut(getFirebaseAuth());
}
