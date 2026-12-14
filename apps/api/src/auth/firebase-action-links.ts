import { Logger } from "@nestjs/common";
import { asHttpResponse } from "../common/http-response";
import {
  firebaseAdminCredentialsConfigured,
  firebaseProjectId,
  getFirebaseAdminAuth,
} from "./firebase-id-token";
import { createSign } from "node:crypto";

const log = new Logger("FirebaseActionLinks");

function normalizePrivateKey(raw: string): string {
  return raw.replace(/\\n/g, "\n").trim();
}

function base64url(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input) : input;
  return buf.toString("base64url");
}

function errorCode(err: unknown): string {
  if (err && typeof err === "object" && "code" in err) {
    return String((err as { code?: string }).code ?? "");
  }
  return "";
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Firebase action link failed";
}

async function googleAccessToken(): Promise<string> {
  const email = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const key = process.env.FIREBASE_PRIVATE_KEY;
  if (!email || !key) {
    throw new Error("Firebase Admin credentials are not configured");
  }
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64url(
    JSON.stringify({
      iss: email,
      scope:
        "https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/cloud-platform",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claim}`);
  const jwt = `${header}.${claim}.${base64url(signer.sign(normalizePrivateKey(key)))}`;
  const res = asHttpResponse(
    await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: jwt,
      }),
    }),
  );
  const body = (await res.json()) as { access_token?: string; error?: string };
  if (!res.ok || !body.access_token) {
    throw new Error(body.error || `Google token HTTP ${res.status}`);
  }
  return body.access_token;
}

/** True when Firebase Auth has an account for this email. */
export async function firebaseUserExists(email: string): Promise<boolean> {
  if (!firebaseAdminCredentialsConfigured()) {
    throw new Error("Firebase Admin credentials are not configured");
  }
  try {
    const auth = await getFirebaseAdminAuth();
    await auth.getUserByEmail(email);
    return true;
  } catch (err) {
    if (errorCode(err) === "auth/user-not-found") return false;
    log.warn(`Admin user lookup failed: ${errorMessage(err)}`);
  }

  const projectId = firebaseProjectId();
  if (!projectId) throw new Error("Firebase Auth is not configured");
  const token = await googleAccessToken();
  const res = asHttpResponse(
    await fetch(
      `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:lookup`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: [email] }),
      },
    ),
  );
  const body = (await res.json()) as { users?: unknown[]; error?: { message?: string } };
  if (!res.ok) {
    throw new Error(body.error?.message || `Firebase lookup HTTP ${res.status}`);
  }
  return Array.isArray(body.users) && body.users.length > 0;
}

async function generateWithAdmin(input: {
  requestType: "VERIFY_EMAIL" | "PASSWORD_RESET";
  email: string;
  continueUrl: string;
}): Promise<string> {
  const auth = await getFirebaseAdminAuth();
  const settings = { url: input.continueUrl, handleCodeInApp: false };
  if (input.requestType === "PASSWORD_RESET") {
    return auth.generatePasswordResetLink(input.email, settings);
  }
  return auth.generateEmailVerificationLink(input.email, settings);
}

async function generateWithRest(input: {
  requestType: "VERIFY_EMAIL" | "PASSWORD_RESET";
  email: string;
  continueUrl: string;
  userIp?: string;
}): Promise<string> {
  const projectId = firebaseProjectId();
  if (!projectId) throw new Error("Firebase Auth is not configured");
  const token = await googleAccessToken();
  const res = asHttpResponse(
    await fetch(
      `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:sendOobCode`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          requestType: input.requestType,
          email: input.email,
          returnOobLink: true,
          continueUrl: input.continueUrl,
          userIp: input.userIp || "127.0.0.1",
        }),
      },
    ),
  );
  const raw = await res.text();
  type OobBody = { oobLink?: string; error?: { message?: string } | string };
  let body: OobBody | null = null;
  try {
    body = raw ? (JSON.parse(raw) as OobBody) : null;
  } catch {
    body = null;
  }
  if (res.ok && body?.oobLink) return body.oobLink;
  const googleMessage =
    body && typeof body.error === "string"
      ? body.error
      : body && typeof body.error === "object"
        ? body.error?.message
        : undefined;
  const message = googleMessage || "Firebase did not return an email action link";
  const err = new Error(message) as Error & { code?: string };
  if (/EMAIL_NOT_FOUND|USER_NOT_FOUND/i.test(message)) err.code = "auth/user-not-found";
  if (/INVALID_EMAIL/i.test(message)) err.code = "auth/invalid-email";
  throw err;
}

export async function generateFirebaseActionLink(input: {
  requestType: "VERIFY_EMAIL" | "PASSWORD_RESET";
  email: string;
  continueUrl: string;
  userIp?: string;
}): Promise<string> {
  if (!firebaseAdminCredentialsConfigured()) {
    throw new Error("Firebase Admin credentials are not configured");
  }
  try {
    return await generateWithAdmin(input);
  } catch (adminErr) {
    const code = errorCode(adminErr);
    if (code === "auth/user-not-found" || code === "auth/invalid-email") {
      throw adminErr;
    }
    log.warn(`Admin action link failed: ${errorMessage(adminErr)}`);
    return generateWithRest(input);
  }
}
