/**
 * Firebase Auth ID token verification.
 *
 * Fail-closed: without FIREBASE_PROJECT_ID, verification refuses tokens.
 * Optional Admin credentials (FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY)
 * enable firebase-admin verifyIdToken (including revocation checks).
 * Without Admin credentials, tokens are still verified against Google JWKS.
 */

export type FirebaseIdClaims = {
  sub: string;
  email?: string;
  emailVerified?: boolean;
  aud?: string | string[];
  iss?: string;
};

const FIREBASE_JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

export function firebaseProjectId(): string | null {
  const id = process.env.FIREBASE_PROJECT_ID?.trim();
  return id || null;
}

export function firebaseAdminCredentialsConfigured(): boolean {
  return Boolean(
    firebaseProjectId() &&
      process.env.FIREBASE_CLIENT_EMAIL?.trim() &&
      process.env.FIREBASE_PRIVATE_KEY?.trim(),
  );
}

/** True when the API can verify Firebase ID tokens. */
export function firebaseAuthConfigured(): boolean {
  return Boolean(firebaseProjectId());
}

function normalizePrivateKey(raw: string): string {
  return raw.replace(/\\n/g, "\n").trim();
}

function asClaims(payload: Record<string, unknown>): FirebaseIdClaims {
  const sub =
    (typeof payload.sub === "string" && payload.sub) ||
    (typeof payload.user_id === "string" && payload.user_id) ||
    "";
  if (!sub) {
    throw new Error("Firebase ID token missing sub");
  }
  return {
    sub,
    email: typeof payload.email === "string" ? payload.email : undefined,
    emailVerified: payload.email_verified === true,
    aud: payload.aud as string | string[] | undefined,
    iss: typeof payload.iss === "string" ? payload.iss : undefined,
  };
}

/** Decode JWT payload without verifying (tests / diagnostics only). */
export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const json = Buffer.from(part, "base64url").toString("utf8");
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function looksLikeFirebaseIdToken(token: string): boolean {
  const payload = decodeJwtPayload(token);
  const iss = typeof payload?.iss === "string" ? payload.iss : "";
  return iss.startsWith("https://securetoken.google.com/");
}

export async function getFirebaseAdminAuth() {
  if (!firebaseAdminCredentialsConfigured()) {
    throw new Error(
      "Firebase Admin credentials are required to send branded auth email. Set FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY.",
    );
  }
  const { cert, getApps, initializeApp } = await import("firebase-admin/app");
  const { getAuth } = await import("firebase-admin/auth");
  const projectId = firebaseProjectId();
  if (!projectId) {
    throw new Error("Firebase Auth is not configured");
  }
  if (!getApps().length) {
    initializeApp({
      credential: cert({
        projectId,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL!.trim(),
        privateKey: normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY!),
      }),
      projectId,
    });
  }
  return getAuth();
}

async function verifyWithAdmin(token: string): Promise<FirebaseIdClaims> {
  const auth = await getFirebaseAdminAuth();
  const decoded = await auth.verifyIdToken(token, true);
  return asClaims(decoded as unknown as Record<string, unknown>);
}

async function verifyWithJwks(token: string): Promise<FirebaseIdClaims> {
  const projectId = firebaseProjectId();
  if (!projectId) {
    throw new Error("Firebase Auth is not configured");
  }
  const jose = await import("jose");
  const JWKS = jose.createRemoteJWKSet(new URL(FIREBASE_JWKS_URL));
  const { payload } = await jose.jwtVerify(token, JWKS, {
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
  });
  return asClaims(payload as Record<string, unknown>);
}

/**
 * Verify a Firebase ID token. Fail-closed without FIREBASE_PROJECT_ID.
 */
export async function verifyFirebaseIdToken(
  token: string,
): Promise<FirebaseIdClaims> {
  if (!token?.trim()) {
    throw new Error("Empty Firebase ID token");
  }
  if (!firebaseAuthConfigured()) {
    throw new Error("Firebase Auth is not configured");
  }
  if (firebaseAdminCredentialsConfigured()) {
    try {
      return await verifyWithAdmin(token);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (!/ES Module|firebase-admin|Cannot find module/i.test(msg)) {
        throw err;
      }
    }
  }
  return verifyWithJwks(token);
}
