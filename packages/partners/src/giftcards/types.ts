import type { GiftCardBrand, LaunchCountry } from "@bitajo/shared";

export type GiftCardFraudDecision = "auto_approve" | "manual_review" | "reject";

export interface SubmitGiftCardSellInput {
  userId: string;
  brand: GiftCardBrand | string;
  faceValueMinor: bigint;
  /** USD face value currency for sell quotes */
  currency: "USD";
  countryCode: LaunchCountry;
  codeOrImageRef: string;
  idempotencyKey: string;
}

export interface GiftCardSellSubmissionResult {
  provider: string;
  providerRef: string;
  fraudDecision: GiftCardFraudDecision;
  riskScore: number;
  /** Local fiat settlement amount after FX + fee (minor units) */
  settlementAsset: "NGN" | "GHS";
  settlementMinor: bigint;
  message?: string;
}

export interface GiftCardCatalogQuery {
  /** ISO country for product catalog (e.g. US) — not Bitajo launch country */
  countryCode?: string;
  productName?: string;
  page?: number;
  size?: number;
}

export interface GiftCardCatalogItem {
  productId: string;
  brand: string;
  productName: string;
  countryCode: string;
  currencyCode: string;
  denominationType: "FIXED" | "RANGE";
  /** Major units (Reloadly-style), e.g. 25 = $25 */
  minAmount?: number;
  maxAmount?: number;
  fixedDenominations?: number[];
  discountPercentage?: number;
  /** Retail-style partner face URL when available (CMS/public). */
  imageUrl?: string;
}

export interface GiftCardBuyInput {
  userId: string;
  productId: string;
  quantity: number;
  /** Major units matching catalog denominations */
  unitPrice: number;
  countryCode: LaunchCountry;
  recipientEmail?: string;
  senderName?: string;
  idempotencyKey: string;
}

export interface GiftCardBuyResult {
  supported: true;
  provider: string;
  providerRef: string;
  productId: string;
  status: "pending" | "completed" | "failed";
  totalAmount: number;
  currencyCode: string;
  message?: string;
}

/** Legacy brand+face stub input (still accepted by API) */
export interface GiftCardBuyStubInput {
  userId: string;
  brand: GiftCardBrand | string;
  faceValueMinor: bigint;
  countryCode: LaunchCountry;
  idempotencyKey: string;
}

export type GiftCardBuyStubResult =
  | { supported: false; message: string }
  | GiftCardBuyResult;

export interface GiftCardProcessorAdapter {
  readonly provider: string;
  submitSell(input: SubmitGiftCardSellInput): Promise<GiftCardSellSubmissionResult>;
  listCatalog(query?: GiftCardCatalogQuery): Promise<GiftCardCatalogItem[]>;
  purchase(input: GiftCardBuyInput): Promise<GiftCardBuyResult>;
  /** Brand-based buy path — mock maps to catalog; live may stub */
  buyStub(input: GiftCardBuyStubInput): Promise<GiftCardBuyStubResult>;
}
