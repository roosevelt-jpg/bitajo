/**
 * Browser Firebase Auth client for customer login/signup.
 * Fail-closed without the public NEXT_PUBLIC_FIREBASE_* config.
 * Do not put Admin SDK secrets in this file or in NEXT_PUBLIC_* vars.
 */

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  signOut,
  applyActionCode,
  type Auth,
  type UserCredential,
} from "firebase/auth";
import { getAuthEmailRedirectTo } from "@/lib/site-url";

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
  return "Firebase Auth is not configured (set NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, NEXT_PUBLIC_FIREBASE_PROJECT_ID, and NEXT_PUBLIC_FIREBASE_APP_ID)";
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
  return auth;
}

export async function signUpWithPassword(input: {
  email: string;
  password: string;
}): Promise<UserCredential> {
  const firebaseAuth = getFirebaseAuth();
  const cred = await createUserWithEmailAndPassword(
    firebaseAuth,
    input.email,
    input.password,
  );
  try {
    await sendEmailVerification(cred.user, {
      url: getAuthEmailRedirectTo("/auth/callback"),
      handleCodeInApp: false,
    });
  } catch {
    /* signup still succeeds; user can resend from login */
  }
  return cred;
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

export async function sendFirebasePasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(getFirebaseAuth(), email, {
    url: getAuthEmailRedirectTo("/login"),
    handleCodeInApp: false,
  });
}

export async function applyFirebaseEmailAction(oobCode: string): Promise<void> {
  await applyActionCode(getFirebaseAuth(), oobCode);
}

export async function getFirebaseIdToken(
  forceRefresh = false,
): Promise<string | null> {
  if (!isFirebaseAuthEnabled()) return null;
  const user = getFirebaseAuth().currentUser;
  if (!user) return null;
  return user.getIdToken(forceRefresh);
}

export async function signOutFirebase() {
  if (!isFirebaseAuthEnabled()) return;
  await signOut(getFirebaseAuth());
}
