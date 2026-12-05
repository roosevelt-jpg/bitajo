import { HOME_FIAT } from "@bitajo/shared";
import { GiftCardProcessorBase } from "../giftcards/adapter.js";
import type {
  GiftCardFraudDecision,
  GiftCardSellSubmissionResult,
  SubmitGiftCardSellInput,
} from "../giftcards/types.js";

/** Mock FX: 1 USD → 1650 NGN / 15.50 GHS (illustrative only) */
const USD_TO_LOCAL: Record<"NGN" | "GHS", number> = {
  NGN: 1650,
  GHS: 15.5,
};

export function mockGiftCardRiskScore(codeOrImageRef: string): number {
  // Deterministic stub: refs containing "fraud" or short codes escalate
  if (/fraud|stolen|deny/i.test(codeOrImageRef)) return 95;
  if (codeOrImageRef.length < 6) return 72;
  if (/review|manual/i.test(codeOrImageRef)) return 60;
  return 18;
}

export function mockGiftCardFraudDecision(score: number): GiftCardFraudDecision {
  if (score >= 85) return "reject";
  if (score >= 50) return "manual_review";
  return "auto_approve";
}

export class MockGiftCardProcessor extends GiftCardProcessorBase {
  readonly provider = "mock-giftcards";

  async submitSell(
    input: SubmitGiftCardSellInput,
  ): Promise<GiftCardSellSubmissionResult> {
    const riskScore = mockGiftCardRiskScore(input.codeOrImageRef);
    const fraudDecision = mockGiftCardFraudDecision(riskScore);
    const settlementAsset = HOME_FIAT[input.countryCode];
    const rate = USD_TO_LOCAL[settlementAsset];
    // faceValueMinor is USD cents; convert then apply 3% fee
    const grossLocal = Math.round((Number(input.faceValueMinor) / 100) * rate * 100);
    const fee = Math.round(grossLocal * 0.03);
    const settlementMinor = BigInt(Math.max(0, grossLocal - fee));

    return {
      provider: this.provider,
      providerRef: `gc-sell-${input.idempotencyKey}`,
      fraudDecision,
      riskScore,
      settlementAsset,
      settlementMinor,
      message:
        fraudDecision === "auto_approve"
          ? "Auto-approved by mock fraud scorer"
          : fraudDecision === "manual_review"
            ? "Queued for ops fraud review"
            : "Rejected by mock fraud rules",
    };
  }
}
