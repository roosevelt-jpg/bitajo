import { HOME_FIAT } from "@bitajo/shared";
import type {
  GiftCardFraudDecision,
  GiftCardSellSubmissionResult,
  SubmitGiftCardSellInput,
} from "../giftcards/types.js";
import { partnerFetchJson, requireEnv } from "./http.js";

type CardtonicEnvelope<T> = {
  success?: boolean;
  message?: string;
  data?: T;
  status?: string | number;
};

type CardtonicTrade = {
  id?: string | number;
  reference?: string;
  status?: string;
  amount?: number;
  settlementAmount?: number;
  payoutAmount?: number;
  currency?: string;
  rate?: number;
};

/**
 * Cardtonic gift-card **sell / buyback** client (Africa-focused).
 *
 * Choice rationale: Cardtonic is a widely used NG/GH gift-card trade platform with a
 * merchant Developer API (partner waitlist → https://cardtonic.com/developer,
 * base `https://api.cardtonic.com/v1`). Reloadly covers **buy** only; sell stays here.
 *
 * Contract (partner-issued paths; overridable via env):
 *   POST {CARDTONIC_TRADE_PATH}  default `/trades`
 *   GET  {CARDTONIC_TRADE_PATH}/:id for status
 *
 * Env (required for live sell): CARDTONIC_API_KEY
 * Optional: CARDTONIC_BASE_URL, CARDTONIC_TRADE_PATH, CARDTONIC_AUTH_HEADER
 */
export class CardtonicSellClient {
  readonly provider = "cardtonic";
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly tradePath: string;
  private readonly authHeader: string;

  constructor() {
    this.apiKey = requireEnv("CARDTONIC_API_KEY");
    this.baseUrl = (
      process.env.CARDTONIC_BASE_URL?.trim() || "https://api.cardtonic.com/v1"
    ).replace(/\/$/, "");
    this.tradePath = (
      process.env.CARDTONIC_TRADE_PATH?.trim() || "/trades"
    ).replace(/\/$/, "");
    this.authHeader =
      process.env.CARDTONIC_AUTH_HEADER?.trim() ||
      `Bearer ${this.apiKey}`;
  }

  async submitSell(
    input: SubmitGiftCardSellInput,
  ): Promise<GiftCardSellSubmissionResult> {
    const settlementAsset = HOME_FIAT[input.countryCode];
    const faceMajor = Number(input.faceValueMinor) / 100;
    const body = await partnerFetchJson<CardtonicEnvelope<CardtonicTrade>>(
      `${this.baseUrl}${this.tradePath}`,
      {
        method: "POST",
        headers: {
          Authorization: this.authHeader,
          "X-API-Key": this.apiKey,
          "Content-Type": "application/json",
          Accept: "application/json",
          "Idempotency-Key": input.idempotencyKey,
          "X-Tonic-Env": process.env.CARDTONIC_ENV?.trim() || "development",
        },
        body: JSON.stringify({
          brand: input.brand,
          cardCode: input.codeOrImageRef,
          faceValue: faceMajor,
          currency: input.currency,
          country: input.countryCode,
          settlementCurrency: settlementAsset,
          userId: input.userId,
          reference: input.idempotencyKey,
        }),
      },
    );

    const trade = body.data ?? {};
    const statusRaw = String(trade.status ?? body.status ?? "pending").toLowerCase();
    const fraudDecision = mapTradeToFraud(statusRaw);
    const settlementMinor = resolveSettlementMinor(
      trade,
      input.faceValueMinor,
      settlementAsset,
    );

    return {
      provider: this.provider,
      providerRef: String(trade.id ?? trade.reference ?? input.idempotencyKey),
      fraudDecision,
      riskScore: fraudDecision === "reject" ? 95 : fraudDecision === "manual_review" ? 60 : 20,
      settlementAsset,
      settlementMinor,
      message:
        body.message ??
        (fraudDecision === "auto_approve"
          ? "Cardtonic trade accepted"
          : fraudDecision === "manual_review"
            ? "Cardtonic trade pending review"
            : "Cardtonic trade rejected"),
    };
  }

  async getTradeStatus(providerRef: string): Promise<{
    providerRef: string;
    fraudDecision: GiftCardFraudDecision;
    status: string;
  }> {
    const body = await partnerFetchJson<CardtonicEnvelope<CardtonicTrade>>(
      `${this.baseUrl}${this.tradePath}/${encodeURIComponent(providerRef)}`,
      {
        method: "GET",
        headers: {
          Authorization: this.authHeader,
          "X-API-Key": this.apiKey,
          Accept: "application/json",
        },
      },
    );
    const trade = body.data ?? {};
    const statusRaw = String(trade.status ?? "pending").toLowerCase();
    return {
      providerRef: String(trade.id ?? providerRef),
      fraudDecision: mapTradeToFraud(statusRaw),
      status: statusRaw,
    };
  }
}

function mapTradeToFraud(status: string): GiftCardFraudDecision {
  if (/reject|fail|declin|invalid|stolen/.test(status)) return "reject";
  if (/pend|review|process|submit|queue/.test(status)) return "manual_review";
  if (/approv|success|complet|paid|settled|accept/.test(status)) return "auto_approve";
  return "manual_review";
}

function resolveSettlementMinor(
  trade: CardtonicTrade,
  faceValueMinor: bigint,
  settlementAsset: "NGN" | "GHS",
): bigint {
  const major =
    trade.settlementAmount ?? trade.payoutAmount ?? trade.amount;
  if (typeof major === "number" && Number.isFinite(major) && major > 0) {
    return BigInt(Math.round(major * 100));
  }
  // Fallback estimate if partner omits settlement (should be rare once live).
  // Gross only — Bitajo sell margin is applied in GiftCardsService.
  const rate = settlementAsset === "NGN" ? 1650 : 15.5;
  const gross = Math.round((Number(faceValueMinor) / 100) * rate * 100);
  return BigInt(Math.max(0, gross));
}
