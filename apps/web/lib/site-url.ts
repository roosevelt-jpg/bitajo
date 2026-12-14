/**
 * Canonical public site origin for auth email redirects and absolute links.
 * Production host: sawamoney.com (also allow Vercel domains via env / dashboard).
 */

export const PRODUCTION_SITE_URL = "https://sawamoney.com";

/** Previous public hosts. Production canonical URLs rewrite these to sawamoney.com. */
const LEGACY_PUBLIC_HOSTS = new Set([
  "bitajo.myflynai.com",
  "www.bitajo.myflynai.com",
  "bitajo.app",
  "www.bitajo.app",
  "bitajo.vercel.app",
  "www.bitajo.vercel.app",
]);

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

/** Rewrite a configured origin when it still names a previous public host. */
export function resolvePublicSiteUrl(raw?: string | null): string {
  const value = raw?.trim() ?? "";
  if (!value) return "";
  try {
    const url = new URL(value);
    if (LEGACY_PUBLIC_HOSTS.has(url.hostname.toLowerCase())) {
      return PRODUCTION_SITE_URL;
    }
    return stripTrailingSlash(value);
  } catch {
    return stripTrailingSlash(value);
  }
}

function isLocalhostOrigin(origin: string): boolean {
  try {
    const { hostname } = new URL(origin);
    return hostname === "localhost" || hostname === "127.0.0.1";
  } catch {
    return /localhost|127\.0\.0\.1/i.test(origin);
  }
}

/**
 * Public site URL. Prefer NEXT_PUBLIC_SITE_URL (or SITE_URL) so confirm emails
 * never bake localhost when the app was built/signed up from a local tab.
 */
export function getSiteUrl(): string {
  const fromEnv = resolvePublicSiteUrl(
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
      process.env.SITE_URL?.trim() ||
      "",
  );
  if (fromEnv) return fromEnv;

  if (typeof window !== "undefined") {
    const origin = window.location.origin;
    if (!isLocalhostOrigin(origin)) return stripTrailingSlash(origin);
  }

  // Production builds must not fall back to localhost for email redirects.
  if (process.env.NODE_ENV === "production") {
    return PRODUCTION_SITE_URL;
  }

  if (typeof window !== "undefined") {
    return stripTrailingSlash(window.location.origin);
  }

  return "http://localhost:3000";
}

/** Firebase email-action continue URL on the production host. */
export function getAuthEmailRedirectTo(path = "/auth/callback"): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${getSiteUrl()}${p}`;
}
