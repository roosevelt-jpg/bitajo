import type {
  GiftCardBuyInput,
  GiftCardBuyResult,
  GiftCardBuyStubInput,
  GiftCardBuyStubResult,
  GiftCardCatalogItem,
  GiftCardCatalogQuery,
  GiftCardProcessorAdapter,
  GiftCardSellSubmissionResult,
  SubmitGiftCardSellInput,
} from "./types.js";

export abstract class GiftCardProcessorBase implements GiftCardProcessorAdapter {
  abstract readonly provider: string;

  abstract submitSell(
    input: SubmitGiftCardSellInput,
  ): Promise<GiftCardSellSubmissionResult>;

  abstract listCatalog(query?: GiftCardCatalogQuery): Promise<GiftCardCatalogItem[]>;

  abstract purchase(input: GiftCardBuyInput): Promise<GiftCardBuyResult>;

  async buyStub(input: GiftCardBuyStubInput): Promise<GiftCardBuyStubResult> {
    const catalog = await this.listCatalog({ productName: String(input.brand) });
    const match =
      catalog.find((p) => p.brand.toLowerCase() === String(input.brand).toLowerCase()) ??
      catalog[0];
    if (!match) {
      return {
        supported: false,
        message: "No gift-card products available for buy",
      };
    }
    const unitPrice =
      match.fixedDenominations?.[0] ??
      match.minAmount ??
      Number(input.faceValueMinor) / 100;
    return this.purchase({
      userId: input.userId,
      productId: match.productId,
      quantity: 1,
      unitPrice,
      countryCode: input.countryCode,
      idempotencyKey: input.idempotencyKey,
    });
  }
}
