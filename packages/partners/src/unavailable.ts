import { PartnerHttpError } from "./live/http.js";

/** True when a live adapter cannot quote, catalog, or settle — do not fabricate. */
export function isPartnerUnavailableError(err: unknown): boolean {
  if (!err || typeof err !== "object") {
    if (typeof err === "string") return matchesUnavailableText(err);
    return false;
  }
  if (err instanceof PartnerHttpError) return true;
  const message =
    err instanceof Error ? err.message : String((err as { message?: unknown }).message ?? "");
  return matchesUnavailableText(message);
}

function matchesUnavailableText(message: string): boolean {
  const m = message.toLowerCase();
  return (
    m.includes("missing required env") ||
    m.includes("fail-closed") ||
    m.includes("fail closed") ||
    m.includes("partner http") ||
    m.includes("coingecko") ||
    m.includes("live partner") ||
    m.includes("quote unavailable") ||
    m.includes("rates unavailable")
  );
}

export function partnerUnavailableMessage(err: unknown): string {
  if (err instanceof Error && err.message.trim()) {
    return err.message;
  }
  return "This service is unavailable because a live provider is not configured or did not respond.";
}
