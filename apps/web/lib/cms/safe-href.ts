/**
 * Allow only relative paths and http(s) absolute URLs for CMS-authored links.
 * Blocks javascript:, data:, vbscript:, and other schemes.
 */
export function safeCmsHref(raw: unknown, fallback = "/"): string {
  const value = String(raw ?? "").trim();
  if (!value) return fallback;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  if (value.startsWith("#")) return value;
  try {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") return url.toString();
  } catch {
    /* fall through */
  }
  return fallback;
}
