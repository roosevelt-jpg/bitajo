/**
 * Mobile Firebase Auth via Identity Toolkit REST.
 * Fail-closed without EXPO_PUBLIC_FIREBASE_* public config.
 * Admin SDK secrets must never ship in the app.
 */

const IDENTITY_TOOLKIT = "https://identitytoolkit.googleapis.com/v1";
const SECURE_TOKEN = "https://securetoken.googleapis.com/v1/token";

export type FirebaseSession = {
  idToken: string;
  refreshToken: string;
  localId: string;
  email?: string;
  expiresIn: number;
};

function readPublicConfig() {
  const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim();
  const projectId = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  const authDomain = process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim();
  const appId = process.env.EXPO_PUBLIC_FIREBASE_APP_ID?.trim();
  return { apiKey, projectId, authDomain, appId };
}

export function isFirebaseAuthEnabled(): boolean {
  const c = readPublicConfig();
  return Boolean(c.apiKey && c.projectId);
}

export function firebaseAuthConfigError(): string {
  return "Firebase Auth is not configured (set EXPO_PUBLIC_FIREBASE_API_KEY and EXPO_PUBLIC_FIREBASE_PROJECT_ID)";
}

function requireApiKey(): string {
  const key = readPublicConfig().apiKey;
  if (!key || !isFirebaseAuthEnabled()) {
    throw new Error(firebaseAuthConfigError());
  }
  return key;
}

async function identityPost<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const apiKey = requireApiKey();
  const res = await fetch(`${IDENTITY_TOOLKIT}/${path}?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => null)) as
    | { error?: { message?: string } }
    | T
    | null;
  if (!res.ok) {
    const msg =
      data && typeof data === "object" && "error" in data
        ? data.error?.message
        : res.statusText;
    throw new Error(msg || "Firebase Auth request failed");
  }
  return data as T;
}

function asSession(data: {
  idToken?: string;
  refreshToken?: string;
  localId?: string;
  email?: string;
  expiresIn?: string;
}): FirebaseSession {
  if (!data.idToken || !data.refreshToken || !data.localId) {
    throw new Error("Firebase Auth did not return a session");
  }
  return {
    idToken: data.idToken,
    refreshToken: data.refreshToken,
    localId: data.localId,
    email: data.email,
    expiresIn: Number(data.expiresIn ?? 3600),
  };
}

export async function signInWithPassword(input: {
  email: string;
  password: string;
}): Promise<FirebaseSession> {
  const data = await identityPost<{
    idToken?: string;
    refreshToken?: string;
    localId?: string;
    email?: string;
    expiresIn?: string;
  }>("accounts:signInWithPassword", {
    email: input.email,
    password: input.password,
    returnSecureToken: true,
  });
  return asSession(data);
}

export async function signUpWithPassword(input: {
  email: string;
  password: string;
}): Promise<FirebaseSession> {
  const data = await identityPost<{
    idToken?: string;
    refreshToken?: string;
    localId?: string;
    email?: string;
    expiresIn?: string;
  }>("accounts:signUp", {
    email: input.email,
    password: input.password,
    returnSecureToken: true,
  });
  return asSession(data);
}

/** Exchange a Google ID token for a Firebase session (Identity Toolkit). */
export async function signInWithGoogleIdToken(
  googleIdToken: string,
): Promise<FirebaseSession> {
  const data = await identityPost<{
    idToken?: string;
    refreshToken?: string;
    localId?: string;
    email?: string;
    expiresIn?: string;
  }>("accounts:signInWithIdp", {
    postBody: `id_token=${encodeURIComponent(googleIdToken)}&providerId=google.com`,
    requestUri: "https://sawamoney.com",
    returnIdpCredential: true,
    returnSecureToken: true,
  });
  return asSession(data);
}

export function googleWebClientId(): string | null {
  return process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || null;
}

export async function sendFirebasePasswordReset(email: string): Promise<void> {
  const { mobileApi } = await import("./api");
  await mobileApi.requestPasswordReset(email.trim());
}

export async function firebaseEmailVerified(idToken: string): Promise<boolean> {
  const data = await identityPost<{ users?: Array<{ emailVerified?: boolean }> }>(
    "accounts:lookup",
    { idToken },
  );
  return data.users?.[0]?.emailVerified === true;
}

export async function refreshFirebaseIdToken(
  refreshToken: string,
): Promise<FirebaseSession> {
  const apiKey = requireApiKey();
  const res = await fetch(
    `${SECURE_TOKEN}?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(refreshToken)}`,
    },
  );
  const data = (await res.json().catch(() => null)) as {
    id_token?: string;
    refresh_token?: string;
    user_id?: string;
    expires_in?: string;
    error?: { message?: string };
  } | null;
  if (!res.ok || !data?.id_token || !data.refresh_token || !data.user_id) {
    throw new Error(data?.error?.message || "Firebase token refresh failed");
  }
  return {
    idToken: data.id_token,
    refreshToken: data.refresh_token,
    localId: data.user_id,
    expiresIn: Number(data.expires_in ?? 3600),
  };
}

export function idTokenExpired(token: string, skewSeconds = 60): boolean {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]!)) as { exp?: number };
    if (typeof payload.exp !== "number") return true;
    return payload.exp * 1000 <= Date.now() + skewSeconds * 1000;
  } catch {
    return true;
  }
}
