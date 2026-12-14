/**
 * Travel Rule VASP messaging stubs (Phase 5).
 * Architecture-ready for IVMS-101-style payloads — not a live network integration.
 */

export type TravelRuleThresholdAsset = "BTC" | "ETH" | "USDT" | "USDC";

/** FATF Recommendation 16 style threshold helper (USD minor units). Stub uses $1,000. */
export const TRAVEL_RULE_USD_THRESHOLD_MINOR = 100_000n; // $1,000.00

export interface TravelRuleParty {
  name: string;
  accountRef: string;
  countryCode?: string;
  vaspName?: string;
}

export interface TravelRuleMessageInput {
  transferId: string;
  assetCode: TravelRuleThresholdAsset;
  amountMinor: bigint;
  /** Approximate USD minor for threshold check (caller supplies FX) */
  amountUsdMinor: bigint;
  originator: TravelRuleParty;
  beneficiary: TravelRuleParty;
}

export interface TravelRuleMessage {
  id: string;
  protocol: "IVMS101-stub";
  status: "not_required" | "draft" | "queued" | "sent" | "failed";
  transferId: string;
  assetCode: TravelRuleThresholdAsset;
  amountMinor: string;
  amountUsdMinor: string;
  originator: TravelRuleParty;
  beneficiary: TravelRuleParty;
  createdAt: string;
  note: string;
}

export function isTravelRuleRequired(amountUsdMinor: bigint): boolean {
  return amountUsdMinor >= TRAVEL_RULE_USD_THRESHOLD_MINOR;
}

export function buildTravelRuleMessage(
  input: TravelRuleMessageInput,
  enabled: boolean,
): TravelRuleMessage {
  const required = isTravelRuleRequired(input.amountUsdMinor);
  const id = `tr-${input.transferId}`;
  if (!enabled) {
    return {
      id,
      protocol: "IVMS101-stub",
      status: "draft",
      transferId: input.transferId,
      assetCode: input.assetCode,
      amountMinor: input.amountMinor.toString(),
      amountUsdMinor: input.amountUsdMinor.toString(),
      originator: input.originator,
      beneficiary: input.beneficiary,
      createdAt: new Date().toISOString(),
      note: "travel.rule flag off — message drafted locally only",
    };
  }
  if (!required) {
    return {
      id,
      protocol: "IVMS101-stub",
      status: "not_required",
      transferId: input.transferId,
      assetCode: input.assetCode,
      amountMinor: input.amountMinor.toString(),
      amountUsdMinor: input.amountUsdMinor.toString(),
      originator: input.originator,
      beneficiary: input.beneficiary,
      createdAt: new Date().toISOString(),
      note: "Below Travel Rule USD threshold",
    };
  }
  return {
    id,
    protocol: "IVMS101-stub",
    status: "queued",
    transferId: input.transferId,
    assetCode: input.assetCode,
    amountMinor: input.amountMinor.toString(),
    amountUsdMinor: input.amountUsdMinor.toString(),
    originator: input.originator,
    beneficiary: input.beneficiary,
    createdAt: new Date().toISOString(),
    note: "Queued for outbound VASP messaging (mock — no network hop)",
  };
}
