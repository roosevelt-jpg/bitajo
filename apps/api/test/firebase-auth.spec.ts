import assert from "node:assert/strict";
import { describe, it, after } from "node:test";
import {
  decodeJwtPayload,
  firebaseAdminCredentialsConfigured,
  firebaseAuthConfigured,
  looksLikeFirebaseIdToken,
  verifyFirebaseIdToken,
} from "../src/auth/firebase-id-token";

describe("firebase-id-token helpers", () => {
  const prev = {
    projectId: process.env.FIREBASE_PROJECT_ID,
    email: process.env.FIREBASE_CLIENT_EMAIL,
    key: process.env.FIREBASE_PRIVATE_KEY,
  };

  after(() => {
    for (const [k, v] of Object.entries({
      FIREBASE_PROJECT_ID: prev.projectId,
      FIREBASE_CLIENT_EMAIL: prev.email,
      FIREBASE_PRIVATE_KEY: prev.key,
    })) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });

  it("fail-closed when FIREBASE_PROJECT_ID is unset", () => {
    delete process.env.FIREBASE_PROJECT_ID;
    delete process.env.FIREBASE_CLIENT_EMAIL;
    delete process.env.FIREBASE_PRIVATE_KEY;
    assert.equal(firebaseAuthConfigured(), false);
    assert.equal(firebaseAdminCredentialsConfigured(), false);
  });

  it("is configured when FIREBASE_PROJECT_ID is set", () => {
    process.env.FIREBASE_PROJECT_ID = "sawa-test-project";
    assert.equal(firebaseAuthConfigured(), true);
    delete process.env.FIREBASE_CLIENT_EMAIL;
    delete process.env.FIREBASE_PRIVATE_KEY;
    assert.equal(firebaseAdminCredentialsConfigured(), false);
  });

  it("admin credentials require project, email, and private key names", () => {
    process.env.FIREBASE_PROJECT_ID = "sawa-test-project";
    process.env.FIREBASE_CLIENT_EMAIL = "firebase-adminsdk@example.iam.gserviceaccount.com";
    process.env.FIREBASE_PRIVATE_KEY = "placeholder-not-a-real-key";
    assert.equal(firebaseAdminCredentialsConfigured(), true);
  });

  it("rejects verification when Firebase is not configured", async () => {
    delete process.env.FIREBASE_PROJECT_ID;
    await assert.rejects(
      () => verifyFirebaseIdToken("aaa.bbb.ccc"),
      /not configured/,
    );
  });

  it("decodeJwtPayload reads sub without verifying", () => {
    const payload = decodeJwtPayload(
      [
        Buffer.from(JSON.stringify({ alg: "RS256" })).toString("base64url"),
        Buffer.from(
          JSON.stringify({
            sub: "firebase-uid-1",
            email: "a@b.c",
            iss: "https://securetoken.google.com/sawa-test-project",
          }),
        ).toString("base64url"),
        "sig",
      ].join("."),
    );
    assert.equal(payload?.sub, "firebase-uid-1");
  });

  it("detects Firebase issuer without verifying", () => {
    const token = [
      Buffer.from(JSON.stringify({ alg: "RS256" })).toString("base64url"),
      Buffer.from(
        JSON.stringify({
          sub: "u1",
          iss: "https://securetoken.google.com/sawa-test-project",
        }),
      ).toString("base64url"),
      "sig",
    ].join(".");
    assert.equal(looksLikeFirebaseIdToken(token), true);
    assert.equal(looksLikeFirebaseIdToken("not-a-jwt"), false);
  });
});
