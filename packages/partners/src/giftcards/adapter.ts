import type {
  GiftCardBuyStubInput,
  GiftCardBuyStubResult,
  GiftCardProcessorAdapter,
  GiftCardSellSubmissionResult,
  SubmitGiftCardSellInput,
} from "./types.js";

export abstract class GiftCardProcessorBase implements GiftCardProcessorAdapter {
  abstract readonly provider: string;

  abstract submitSell(
    input: SubmitGiftCardSellInput,
  ): Promise<GiftCardSellSubmissionResult>;

  async buyStub(_input: GiftCardBuyStubInput): Promise<GiftCardBuyStubResult> {
    return {
      supported: false,
      message: "Gift-card buy is a Phase 2 stub — sell-first only",
    };
  }
}
