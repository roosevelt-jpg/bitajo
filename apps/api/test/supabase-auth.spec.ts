import assert from "node:assert/strict";
import { describe, it, before, after } from "node:test";
import { SignJWT } from "jose";
import {
  decodeJwtPayload,
  resolveSupabaseJwksUrl,
  supabaseJwtConfigured,
  verifySupabaseAccessToken,
} from "../src/auth/supabase-jwt";

const SECRET = "test-supabase-jwt-secret-for-unit-tests-only";

describe("supabase-jwt helpers", () => {
  const prev = {
    secret: process.env.SUPABASE_JWT_SECRET,
    url: process.env.SUPABASE_URL,
    jwks: process.env.SUPABASE_JWKS_URL,
  };

  after(() => {
    for (const [k, v] of Object.entries({
      SUPABASE_JWT_SECRET: prev.secret,
      SUPABASE_URL: prev.url,
      SUPABASE_JWKS_URL: prev.jwks,
    })) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });

  it("fail-closed when no Supabase verify env is set", () => {
    delete process.env.SUPABASE_JWT_SECRET;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_JWKS_URL;
    assert.equal(supabaseJwtConfigured(), false);
  });

  it("resolves JWKS URL from SUPABASE_URL", () => {
    delete process.env.SUPABASE_JWKS_URL;
    process.env.SUPABASE_URL = "https://abc.supabase.co/";
    assert.equal(
      resolveSupabaseJwksUrl(),
      "https://abc.supabase.co/auth/v1/.well-known/jwks.json",
    );
  });

  it("verifies HS256 access tokens with SUPABASE_JWT_SECRET", async () => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_JWKS_URL;
    process.env.SUPABASE_JWT_SECRET = SECRET;

    const token = await new SignJWT({
      email: "user@example.com",
      role: "authenticated",
    })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("supabase-user-uuid-1")
      .setIssuedAt()
      .setExpirationTime("15m")
      .sign(new TextEncoder().encode(SECRET));

    const claims = await verifySupabaseAccessToken(token);
    assert.equal(claims.sub, "supabase-user-uuid-1");
    assert.equal(claims.email, "user@example.com");
  });

  it("rejects tokens when secret mismatches", async () => {
    process.env.SUPABASE_JWT_SECRET = SECRET;
    const token = await new SignJWT({ email: "x@y.z" })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("u2")
      .setExpirationTime("15m")
      .sign(new TextEncoder().encode("wrong-secret-value-xxxxxxxxxxxxxxxx"));

    await assert.rejects(() => verifySupabaseAccessToken(token));
  });

  it("decodeJwtPayload reads sub without verifying", () => {
    const payload = decodeJwtPayload(
      [
        Buffer.from(JSON.stringify({ alg: "HS256" })).toString("base64url"),
        Buffer.from(JSON.stringify({ sub: "abc", email: "a@b.c" })).toString(
          "base64url",
        ),
        "sig",
      ].join("."),
    );
    assert.equal(payload?.sub, "abc");
  });
});

describe("supabaseJwtConfigured", () => {
  before(() => {
    delete process.env.SUPABASE_JWT_SECRET;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_JWKS_URL;
  });

  it("is true when only JWT secret is set", () => {
    process.env.SUPABASE_JWT_SECRET = "x";
    assert.equal(supabaseJwtConfigured(), true);
    delete process.env.SUPABASE_JWT_SECRET;
  });
});
