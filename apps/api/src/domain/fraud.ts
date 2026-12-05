/**
 * Advanced fraud hooks (Phase 4 stubs).
 * Wiring real ML / graph features is gated by `fraud.advanced`.
 */

export type FraudSignal =
  | "velocity_user"
  | "velocity_device"
  | "shared_instrument"
  | "geo_mismatch"
  | "gift_card_pattern"
  | "card_bust_out"
  | "new_device_withdraw";

export interface FraudContext {
  userId: string;
  action:
    | "payout"
    | "giftcard_sell"
    | "card_topup"
    | "checkout"
    | "login"
    | "signup";
  amountMinor?: bigint;
  assetCode?: string;
  deviceFingerprint?: string;
  ipCountry?: string;
  userCountry?: string;
  signals?: FraudSignal[];
}

export interface FraudDecision {
  score: number;
  disposition: "allow" | "review" | "block";
  signals: FraudSignal[];
  reason: string;
  /** When fraud.advanced is off, always allow with note */
  advanced: boolean;
}

/** Deterministic stub scorer — no ML weights; production replaces this module */
export function scoreFraudStub(ctx: FraudContext, advancedEnabled: boolean): FraudDecision {
  if (!advancedEnabled) {
    return {
      score: 0,
      disposition: "allow",
      signals: [],
      reason: "fraud.advanced disabled — stub allow",
      advanced: false,
    };
  }

  const signals: FraudSignal[] = [...(ctx.signals ?? [])];
  let score = 5;

  if (ctx.ipCountry && ctx.userCountry && ctx.ipCountry !== ctx.userCountry) {
    signals.push("geo_mismatch");
    score += 35;
  }
  if (ctx.action === "giftcard_sell") {
    signals.push("gift_card_pattern");
    score += 15;
  }
  if (ctx.action === "payout" && ctx.amountMinor !== undefined && ctx.amountMinor > 500_000_00n) {
    signals.push("velocity_user");
    score += 25;
  }
  if (ctx.action === "card_topup") {
    signals.push("card_bust_out");
    score += 10;
  }

  const disposition: FraudDecision["disposition"] =
    score >= 70 ? "block" : score >= 40 ? "review" : "allow";

  return {
    score,
    disposition,
    signals: [...new Set(signals)],
    reason: `stub score=${score}`,
    advanced: true,
  };
}

export function assertFraudAllow(decision: FraudDecision): void {
  if (decision.disposition === "block") {
    const err = new Error(`Blocked by fraud controls: ${decision.reason}`);
    (err as Error & { statusCode: number }).statusCode = 403;
    throw err;
  }
}
