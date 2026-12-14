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
  const payload = {
    requestType: input.requestType,
    email: input.email,
    returnOobLink: true,
    continueUrl: input.continueUrl,
    userIp: input.userIp || "127.0.0.1",
  };
  const res = asHttpResponse(
    await fetch(
      `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:sendOobCode`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "X-Client-Version": "Node/Admin/sawa",
          "x-goog-user-project": projectId,
        },
        body: JSON.stringify(payload),
      },
    ),
  );
  const body = (await res.json()) as {
    oobLink?: string;
    error?: { message?: string } | string;
  } | null;
  if (res.ok && body?.oobLink) return body.oobLink;
  const googleMessage =
    body && typeof body.error === "string"
      ? body.error
      : body && typeof body.error === "object"
        ? body.error?.message
        : undefined;
  const message =
    googleMessage ||
    `Firebase action link HTTP ${res.status} keys=${body ? Object.keys(body).join(",") : "none"}`;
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
    try {
      return await generateWithRest(input);
    } catch (restErr) {
      const restCode = errorCode(restErr);
      if (restCode === "auth/user-not-found" || restCode === "auth/invalid-email") {
        throw restErr;
      }
      const err = new Error(
        `Firebase action link failed. Admin: ${errorMessage(adminErr)}. REST: ${errorMessage(restErr)}`,
      ) as Error & { code?: string };
      throw err;
    }
  }
}
