/**
 * Supabase Auth JWT verification helpers.
 *
 * Fail-closed: without SUPABASE_JWT_SECRET or a JWKS source, verification
 * refuses tokens (no invented secrets).
 *
 * Magic-link / email OTP tokens use the same access-token shape once issued;
 * keep this verifier as the single Nest entry point for those later.
 */

export type SupabaseJwtClaims = {
  sub: string;
  email?: string;
  role?: string;
  aud?: string | string[];
  iss?: string;
};

export function supabaseJwtConfigured(): boolean {
  return Boolean(
    process.env.SUPABASE_JWT_SECRET?.trim() ||
      process.env.SUPABASE_JWKS_URL?.trim() ||
      process.env.SUPABASE_URL?.trim(),
  );
}

export function resolveSupabaseJwksUrl(): string | null {
  const explicit = process.env.SUPABASE_JWKS_URL?.trim();
  if (explicit) return explicit;
  const base = process.env.SUPABASE_URL?.trim();
  if (!base) return null;
  return `${base.replace(/\/$/, "")}/auth/v1/.well-known/jwks.json`;
}

function asClaims(payload: Record<string, unknown>): SupabaseJwtClaims {
  const sub = payload.sub;
  if (typeof sub !== "string" || !sub) {
    throw new Error("Supabase token missing sub");
  }
  return {
    sub,
    email: typeof payload.email === "string" ? payload.email : undefined,
    role: typeof payload.role === "string" ? payload.role : undefined,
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

/**
 * Verify a Supabase access token.
 * Prefers HS256 via SUPABASE_JWT_SECRET; otherwise remote JWKS.
 */
export async function verifySupabaseAccessToken(
  token: string,
): Promise<SupabaseJwtClaims> {
  if (!token?.trim()) {
    throw new Error("Empty Supabase token");
  }
  if (!supabaseJwtConfigured()) {
    throw new Error("Supabase JWT verification is not configured");
  }

  const jose = await import("jose");
  const secret = process.env.SUPABASE_JWT_SECRET?.trim();

  if (secret) {
    const key = new TextEncoder().encode(secret);
    const { payload } = await jose.jwtVerify(token, key, {
      algorithms: ["HS256"],
    });
    return asClaims(payload as Record<string, unknown>);
  }

  const jwksUrl = resolveSupabaseJwksUrl();
  if (!jwksUrl) {
    throw new Error("Supabase JWKS URL is not configured");
  }

  const JWKS = jose.createRemoteJWKSet(new URL(jwksUrl));
  const { payload } = await jose.jwtVerify(token, JWKS);
  return asClaims(payload as Record<string, unknown>);
}
