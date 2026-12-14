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

function adminResponseDetail(err: unknown): string {
  const http =
    err && typeof err === "object" && "httpResponse" in err
      ? (err as { httpResponse?: { status?: number; data?: unknown } }).httpResponse
      : undefined;
  const data = http?.data;
  const keys =
    data && typeof data === "object" ? Object.keys(data as object).join(",") : "none";
  const googleMessage =
    data && typeof data === "object" && "error" in data
      ? String(
          typeof (data as { error?: unknown }).error === "string"
            ? (data as { error: string }).error
            : ((data as { error?: { message?: string } }).error?.message ?? ""),
        )
      : "";
  return `adminHttp=${http?.status ?? "none"} keys=${keys}${googleMessage ? ` ${googleMessage}` : ""}`;
}

async function grantedAuthPermissions(token: string, projectId: string): Promise<string> {
  const res = asHttpResponse(
    await fetch(
      `https://cloudresourcemanager.googleapis.com/v1/projects/${projectId}:testIamPermissions`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          permissions: [
            "firebaseauth.users.sendEmail",
            "firebaseauth.users.get",
            "firebaseauth.users.update",
          ],
        }),
      },
    ),
  );
  const body = (await res.json()) as { permissions?: string[]; error?: { message?: string } };
  if (!res.ok) {
    return `iam=${res.status} ${body.error?.message ?? "denied"}`;
  }
  return `iam=${(body.permissions ?? []).join(",") || "none"}`;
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
  const raw = await res.text();
  type OobBody = {
    oobLink?: string;
    error?: { message?: string } | string;
  };
  let body: OobBody | null = null;
  try {
    body = raw ? (JSON.parse(raw) as OobBody) : null;
  } catch {
    body = null;
  }
  if (res.ok && body?.oobLink) return body.oobLink;
  if (res.ok && raw.includes("oobLink") && !body?.oobLink) {
    throw new Error("Firebase action link response could not be parsed");
  }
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
      let iam = "iam=unchecked";
      try {
        const projectId = firebaseProjectId();
        if (projectId) iam = await grantedAuthPermissions(await googleAccessToken(), projectId);
      } catch (iamErr) {
        iam = `iam=${errorMessage(iamErr)}`;
      }
      const project = firebaseProjectId() === "sawa-dbc07" ? "project=sawa" : "project=other";
      let scopes = "scopes=unchecked";
      try {
        const token = await googleAccessToken();
        const info = asHttpResponse(
          await fetch(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(token)}`),
        );
        const infoBody = (await info.json()) as { scope?: string; error?: string };
        scopes = info.ok ? `scopes=${infoBody.scope ?? "none"}` : `scopes=${infoBody.error ?? info.status}`;
      } catch (scopeErr) {
        scopes = `scopes=${errorMessage(scopeErr)}`;
      }
      let alt = "alt=unchecked";
      try {
        const token = await googleAccessToken();
        const altRes = asHttpResponse(
          await fetch("https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              requestType: "PASSWORD_RESET",
              email: input.email,
              returnOobLink: true,
              targetProjectId: firebaseProjectId(),
              userIp: input.userIp || "127.0.0.1",
            }),
          }),
        );
        const altRaw = await altRes.text();
        let altKeys = "none";
        try {
          altKeys = Object.keys(JSON.parse(altRaw) as object).join(",");
        } catch {
          altKeys = "unparsed";
        }
        alt = `alt=${altRes.status} keys=${altKeys} oob=${altRaw.includes("oobLink")}`;
      } catch (altErr) {
        alt = `alt=${errorMessage(altErr)}`;
      }
      const accountProject =
        process.env.FIREBASE_CLIENT_EMAIL?.trim().endsWith("@sawa-dbc07.iam.gserviceaccount.com")
          ? "account=sawa"
          : "account=other";
      let bare = "bare=unchecked";
      try {
        const auth = await getFirebaseAdminAuth();
        const link = await auth.generatePasswordResetLink(input.email);
        bare = link ? "bare=link" : "bare=empty";
      } catch (bareErr) {
        bare = `bare=${errorCode(bareErr) || errorMessage(bareErr)} ${adminResponseDetail(bareErr)}`;
      }
      const err = new Error(
        `Firebase action link failed. Admin: ${errorMessage(adminErr)} ${adminResponseDetail(adminErr)}. REST: ${errorMessage(restErr)}. ${iam}. ${project}. ${accountProject}. ${scopes}. ${alt}. ${bare}`,
      ) as Error & { code?: string };
      throw err;
    }
  }
}
