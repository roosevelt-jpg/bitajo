import { GiftCardProcessorBase } from "../giftcards/adapter.js";
import type {
  GiftCardBuyInput,
  GiftCardBuyResult,
  GiftCardCatalogItem,
  GiftCardCatalogQuery,
  GiftCardSellSubmissionResult,
  SubmitGiftCardSellInput,
} from "../giftcards/types.js";
import { CardtonicSellClient } from "./cardtonic-sell.js";
import { ReloadlyGiftCardAdapter } from "./reloadly-giftcards.js";

/**
 * Live gift cards: Reloadly **buy** + Cardtonic **sell**.
 * Construct fails closed without RELOADLY_* and CARDTONIC_API_KEY.
 */
export class LiveGiftCardProcessor extends GiftCardProcessorBase {
  readonly provider = "reloadly+cardtonic";
  private readonly buy: ReloadlyGiftCardAdapter;
  private readonly sell: CardtonicSellClient;

  constructor() {
    super();
    this.buy = new ReloadlyGiftCardAdapter();
    this.sell = new CardtonicSellClient();
  }

  submitSell(input: SubmitGiftCardSellInput): Promise<GiftCardSellSubmissionResult> {
    return this.sell.submitSell(input);
  }

  listCatalog(query?: GiftCardCatalogQuery): Promise<GiftCardCatalogItem[]> {
    return this.buy.listCatalog(query);
  }

  purchase(input: GiftCardBuyInput): Promise<GiftCardBuyResult> {
    return this.buy.purchase(input);
  }
}
