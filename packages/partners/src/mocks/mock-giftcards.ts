import { HOME_FIAT } from "@bitajo/shared";
import { GiftCardProcessorBase } from "../giftcards/adapter.js";
import type {
  GiftCardBuyInput,
  GiftCardBuyResult,
  GiftCardCatalogItem,
  GiftCardCatalogQuery,
  GiftCardFraudDecision,
  GiftCardSellSubmissionResult,
  SubmitGiftCardSellInput,
} from "../giftcards/types.js";

/** Mock FX: 1 USD → 1650 NGN / 15.50 GHS (illustrative only) */
const USD_TO_LOCAL: Record<"NGN" | "GHS", number> = {
  NGN: 1650,
  GHS: 15.5,
};

const MOCK_CATALOG: GiftCardCatalogItem[] = [
  {
    productId: "mock-amazon-us",
    brand: "Amazon",
    productName: "Amazon US",
    countryCode: "US",
    currencyCode: "USD",
    denominationType: "FIXED",
    fixedDenominations: [10, 25, 50, 100],
    discountPercentage: 3.5,
    imageUrl: "/cms-media/seed/giftcard_amazon.svg",
  },
  {
    productId: "mock-apple-us",
    brand: "Apple",
    productName: "Apple US",
    countryCode: "US",
    currencyCode: "USD",
    denominationType: "FIXED",
    fixedDenominations: [15, 25, 50],
    discountPercentage: 2,
    imageUrl: "/cms-media/seed/giftcard_apple.svg",
  },
  {
    productId: "mock-google-play",
    brand: "Google Play",
    productName: "Google Play",
    countryCode: "US",
    currencyCode: "USD",
    denominationType: "RANGE",
    minAmount: 10,
    maxAmount: 100,
    discountPercentage: 4,
    imageUrl: "/cms-media/seed/giftcard_google.svg",
  },
  {
    productId: "mock-steam",
    brand: "Steam",
    productName: "Steam Wallet",
    countryCode: "US",
    currencyCode: "USD",
    denominationType: "FIXED",
    fixedDenominations: [20, 50],
    discountPercentage: 5,
    imageUrl: "/cms-media/seed/giftcard_steam.svg",
  },
];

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
    // Partner-style gross only — Bitajo sell margin is applied in GiftCardsService.
    const grossLocal = Math.round((Number(input.faceValueMinor) / 100) * rate * 100);
    const settlementMinor = BigInt(Math.max(0, grossLocal));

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

  async listCatalog(query: GiftCardCatalogQuery = {}): Promise<GiftCardCatalogItem[]> {
    let items = [...MOCK_CATALOG];
    if (query.countryCode) {
      const cc = query.countryCode.toUpperCase();
      items = items.filter((p) => p.countryCode === cc);
    }
    if (query.productName) {
      const q = query.productName.toLowerCase();
      items = items.filter(
        (p) =>
          p.productName.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q),
      );
    }
    const size = query.size ?? 50;
    const page = Math.max(1, query.page ?? 1);
    const start = (page - 1) * size;
    return items.slice(start, start + size);
  }

  async purchase(input: GiftCardBuyInput): Promise<GiftCardBuyResult> {
    const catalog = await this.listCatalog();
    const product = catalog.find((p) => p.productId === input.productId);
    if (!product) {
      return {
        supported: true,
        provider: this.provider,
        providerRef: `gc-buy-fail-${input.idempotencyKey}`,
        productId: input.productId,
        status: "failed",
        totalAmount: 0,
        currencyCode: "USD",
        message: `Unknown mock product ${input.productId}`,
      };
    }
    const qty = Math.max(1, input.quantity || 1);
    return {
      supported: true,
      provider: this.provider,
      providerRef: `gc-buy-${input.idempotencyKey}`,
      productId: product.productId,
      status: "completed",
      totalAmount: input.unitPrice * qty,
      currencyCode: product.currencyCode,
      message: `Mock buy ${product.brand} ×${qty}`,
    };
  }
}
