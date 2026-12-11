import { createHash } from "node:crypto";
import {
  CORRIDOR_COUNTRIES,
  type CorridorCountry,
  isExpansionCountry,
  isLaunchCountry,
} from "@bitajo/shared";

export const BUSINESS_ORG_COUNTRIES = [...CORRIDOR_COUNTRIES] as const;
export type BusinessOrgCountry = (typeof BUSINESS_ORG_COUNTRIES)[number];

export function isBusinessOrgCountry(code: string): code is BusinessOrgCountry {
  return (BUSINESS_ORG_COUNTRIES as readonly string[]).includes(code);
}

export function hashBusinessApiKey(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

export function parseBusinessApiKey(raw: string): {
  ok: boolean;
  sandbox: boolean;
  prefix: string;
  reason?: string;
} {
  const key = raw.trim();
  if (!key) return { ok: false, sandbox: false, prefix: "", reason: "missing api key" };
  const sandbox = key.startsWith("bj_test_");
  const live = key.startsWith("bj_live_");
  if (!sandbox && !live) {
    return { ok: false, sandbox: false, prefix: "", reason: "key must start with bj_test_ or bj_live_" };
  }
  if (key.length < 24) {
    return { ok: false, sandbox, prefix: key.slice(0, 16), reason: "key too short" };
  }
  return { ok: true, sandbox, prefix: key.slice(0, 16) };
}

/** Settlement asset for B2B sandbox payouts until expansion ledger assets ship. */
export function businessCountryHomeFiat(code: BusinessOrgCountry): "NGN" | "GHS" | "USD" {
  if (isLaunchCountry(code)) return code === "NG" ? "NGN" : "GHS";
  // Expansion orgs settle sandbox payouts in USD until KES/ZAR/… join AssetCode.
  if (isExpansionCountry(code)) return "USD";
  return "USD";
}

export const BUSINESS_SANDBOX_EVENTS = [
  "payout.settled",
  "checkout.paid",
  "card.funded",
  "kyb.approved",
] as const;
