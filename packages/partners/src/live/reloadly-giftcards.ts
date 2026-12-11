import { HOME_FIAT } from "@bitajo/shared";
import { GiftCardProcessorBase } from "../giftcards/adapter.js";
import type {
  GiftCardBuyInput,
  GiftCardBuyResult,
  GiftCardCatalogItem,
  GiftCardCatalogQuery,
  GiftCardSellSubmissionResult,
  SubmitGiftCardSellInput,
} from "../giftcards/types.js";
import {
  mockGiftCardFraudDecision,
  mockGiftCardRiskScore,
} from "../mocks/mock-giftcards.js";
import { partnerFetchJson, requireEnv } from "./http.js";

type TokenResponse = {
  access_token: string;
  expires_in?: number;
  token_type?: string;
};

type ReloadlyProduct = {
  productId: number | string;
  productName?: string;
  countryCode?: string;
  currencyCode?: string;
  denominationType?: string;
  minRecipientDenomination?: number;
  maxRecipientDenomination?: number;
  fixedRecipientDenominations?: number[];
  discountPercentage?: number;
  brand?: { brandId?: number; brandName?: string };
};

type ReloadlyProductsPage = {
  content?: ReloadlyProduct[];
  totalPages?: number;
};

type ReloadlyOrder = {
  transactionId?: number | string;
  status?: string;
  amount?: number;
  currencyCode?: string;
  product?: { productId?: number | string; currencyCode?: string };
};

const USD_TO_LOCAL: Record<"NGN" | "GHS", number> = {
  NGN: 1650,
  GHS: 15.5,
};

/**
 * Reloadly gift-card **buy** adapter (catalog + purchase).
 * Sell of used codes is not Reloadly — live factory uses Cardtonic via LiveGiftCardProcessor.
 * Env: RELOADLY_CLIENT_ID, RELOADLY_CLIENT_SECRET (never logged).
 */
export class ReloadlyGiftCardAdapter extends GiftCardProcessorBase {
  readonly provider = "reloadly";
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly audience: string;
  private readonly baseUrl: string;
  private readonly authUrl: string;
  private accessToken: string | null = null;
  private tokenExpiresAt = 0;

  constructor() {
    super();
    this.clientId = requireEnv("RELOADLY_CLIENT_ID");
    this.clientSecret = requireEnv("RELOADLY_CLIENT_SECRET");
    this.audience = (
      process.env.RELOADLY_GIFT_CARDS_AUDIENCE?.trim() ||
      "https://giftcards-sandbox.reloadly.com"
    ).replace(/\/$/, "");
    this.baseUrl = (
      process.env.RELOADLY_BASE_URL?.trim() || this.audience
    ).replace(/\/$/, "");
    this.authUrl = (
      process.env.RELOADLY_AUTH_URL?.trim() || "https://auth.reloadly.com/oauth/token"
    ).replace(/\/$/, "");
  }

  /**
   * Reloadly is buy-only. Prefer LiveGiftCardProcessor (Cardtonic sell).
   * Kept for direct unit use: local mock scoring only when explicitly constructed.
   */
  async submitSell(
    input: SubmitGiftCardSellInput,
  ): Promise<GiftCardSellSubmissionResult> {
    const riskScore = mockGiftCardRiskScore(input.codeOrImageRef);
    const fraudDecision = mockGiftCardFraudDecision(riskScore);
    const settlementAsset = HOME_FIAT[input.countryCode];
    const rate = USD_TO_LOCAL[settlementAsset];
    const grossLocal = Math.round((Number(input.faceValueMinor) / 100) * rate * 100);
    const fee = Math.round(grossLocal * 0.03);
    const settlementMinor = BigInt(Math.max(0, grossLocal - fee));
    return {
      provider: this.provider,
      providerRef: `reloadly-sell-local-${input.idempotencyKey}`,
      fraudDecision,
      riskScore,
      settlementAsset,
      settlementMinor,
      message:
        fraudDecision === "auto_approve"
          ? "Auto-approved (local sell scorer; use LiveGiftCardProcessor for Cardtonic)"
          : fraudDecision === "manual_review"
            ? "Queued for ops fraud review"
            : "Rejected by local fraud rules",
    };
  }

  async listCatalog(query: GiftCardCatalogQuery = {}): Promise<GiftCardCatalogItem[]> {
    const token = await this.getAccessToken();
    const params = new URLSearchParams();
    params.set("size", String(query.size ?? 20));
    params.set("page", String(Math.max(1, query.page ?? 1)));
    if (query.countryCode) params.set("countryCode", query.countryCode.toUpperCase());
    if (query.productName) params.set("productName", query.productName);

    const body = await partnerFetchJson<ReloadlyProductsPage | ReloadlyProduct[]>(
      `${this.baseUrl}/products?${params}`,
      {
        method: "GET",
        headers: this.apiHeaders(token),
      },
    );

    const rows = Array.isArray(body) ? body : (body.content ?? []);
    return rows.map((p) => this.mapProduct(p));
  }

  async purchase(input: GiftCardBuyInput): Promise<GiftCardBuyResult> {
    const token = await this.getAccessToken();
    const qty = Math.max(1, Math.floor(input.quantity || 1));
    const payload: Record<string, unknown> = {
      productId: Number(input.productId) || input.productId,
      quantity: qty,
      unitPrice: input.unitPrice,
      customIdentifier: input.idempotencyKey.slice(0, 100),
      senderName: input.senderName ?? "Bitajo",
    };
    if (input.recipientEmail) payload.recipientEmail = input.recipientEmail;

    const body = await partnerFetchJson<ReloadlyOrder>(`${this.baseUrl}/orders`, {
      method: "POST",
      headers: this.apiHeaders(token),
      body: JSON.stringify(payload),
    });

    const statusRaw = (body.status ?? "SUCCESSFUL").toUpperCase();
    const status: GiftCardBuyResult["status"] =
      statusRaw.includes("FAIL") || statusRaw.includes("ERROR")
        ? "failed"
        : statusRaw.includes("PEND")
          ? "pending"
          : "completed";

    return {
      supported: true,
      provider: this.provider,
      providerRef: String(body.transactionId ?? input.idempotencyKey),
      productId: String(body.product?.productId ?? input.productId),
      status,
      totalAmount: Number(body.amount ?? input.unitPrice * qty),
      currencyCode: body.currencyCode ?? body.product?.currencyCode ?? "USD",
      message: `Reloadly order ${status}`,
    };
  }

  private mapProduct(p: ReloadlyProduct): GiftCardCatalogItem {
    const denom = (p.denominationType ?? "FIXED").toUpperCase();
    return {
      productId: String(p.productId),
      brand: p.brand?.brandName ?? p.productName ?? String(p.productId),
      productName: p.productName ?? p.brand?.brandName ?? String(p.productId),
      countryCode: (p.countryCode ?? "US").toUpperCase(),
      currencyCode: (p.currencyCode ?? "USD").toUpperCase(),
      denominationType: denom === "RANGE" ? "RANGE" : "FIXED",
      minAmount: p.minRecipientDenomination,
      maxAmount: p.maxRecipientDenomination,
      fixedDenominations: p.fixedRecipientDenominations,
      discountPercentage: p.discountPercentage,
    };
  }

  private apiHeaders(token: string): Record<string, string> {
    return {
      Authorization: `Bearer ${token}`,
      Accept: "application/com.reloadly.giftcards-v1+json",
      "Content-Type": "application/json",
    };
  }

  private async getAccessToken(): Promise<string> {
    const now = Date.now();
    if (this.accessToken && now < this.tokenExpiresAt - 60_000) {
      return this.accessToken;
    }
    const body = await partnerFetchJson<TokenResponse>(this.authUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        client_id: this.clientId,
        client_secret: this.clientSecret,
        grant_type: "client_credentials",
        audience: this.audience,
      }),
    });
    if (!body.access_token) {
      throw new Error("Reloadly auth did not return access_token");
    }
    this.accessToken = body.access_token;
    const ttlSec = Number(body.expires_in ?? 3600);
    this.tokenExpiresAt = now + ttlSec * 1000;
    return this.accessToken;
  }
}
