import { createSign } from "node:crypto";
import { asHttpResponse } from "../common/http-response";
import {
  firebaseAdminCredentialsConfigured,
  firebaseProjectId,
} from "./firebase-id-token";

function normalizePrivateKey(raw: string): string {
  return raw.replace(/\\n/g, "\n").trim();
}

function base64url(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input) : input;
  return buf.toString("base64url");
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

export async function generateFirebaseActionLink(input: {
  requestType: "VERIFY_EMAIL" | "PASSWORD_RESET";
  email: string;
  continueUrl: string;
}): Promise<string> {
  if (!firebaseAdminCredentialsConfigured()) {
    throw new Error("Firebase Admin credentials are not configured");
  }
  const projectId = firebaseProjectId();
  if (!projectId) throw new Error("Firebase Auth is not configured");
  const token = await googleAccessToken();
  const payload = JSON.stringify({
    requestType: input.requestType,
    email: input.email,
    returnOobLink: true,
    continueUrl: input.continueUrl,
  });
  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "x-goog-user-project": projectId,
  };
  let res = asHttpResponse(
    await fetch("https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode", {
      method: "POST",
      headers,
      body: payload,
    }),
  );
  let body = (await res.json()) as {
    oobLink?: string;
    error?: { message?: string } | string;
  } | null;
  if (!body?.oobLink) {
    res = asHttpResponse(
      await fetch(
        `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:sendOobCode`,
        { method: "POST", headers, body: payload },
      ),
    );
    body = (await res.json()) as typeof body;
  }
  if (!res.ok || !body?.oobLink) {
    const lookup = asHttpResponse(
      await fetch(
        `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:lookup`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            "x-goog-user-project": projectId,
          },
          body: JSON.stringify({ email: [input.email] }),
        },
      ),
    );
    const errorMessage =
      body && typeof body.error === "string"
        ? body.error
        : body && typeof body.error === "object"
          ? body.error?.message
          : undefined;
    const message =
      errorMessage ||
      `Firebase action link HTTP ${res.status} keys=${body ? Object.keys(body).join(",") : "none"} lookup=${lookup.status}`;
    const err = new Error(message) as Error & { code?: string };
    if (/EMAIL_NOT_FOUND|USER_NOT_FOUND/i.test(message)) err.code = "auth/user-not-found";
    if (/INVALID_EMAIL/i.test(message)) err.code = "auth/invalid-email";
    throw err;
  }
  return body.oobLink;
}
