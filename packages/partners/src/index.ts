export type {
  CreateVirtualAccountInput,
  FiatRailAdapter,
  InitiatePayoutInput,
  NameEnquiryInput,
  NameEnquiryResult,
  PayoutResult,
  VerifyWebhookInput,
  VirtualAccountResult,
} from "./fiat/types.js";
export { NigeriaFiatAdapter } from "./fiat/ng-adapter.js";
export { GhanaFiatAdapter } from "./fiat/gh-adapter.js";

export type {
  CreateDepositAddressInput,
  CryptoWithdrawResult,
  CustodianAdapter,
  DepositAddressResult,
  InitiateCryptoWithdrawInput,
  VerifyCustodianWebhookInput,
} from "./custodian/types.js";

export type {
  CreateUsdReceiveAccountInput,
  CreditUsdInboundInput,
  CreditUsdInboundResult,
  UsdRailAdapter,
  UsdReceiveAccountResult,
  VerifyUsdWebhookInput,
} from "./usd/types.js";
export { UsdRailBaseAdapter } from "./usd/adapter.js";

export type {
  GiftCardBuyStubInput,
  GiftCardBuyStubResult,
  GiftCardFraudDecision,
  GiftCardProcessorAdapter,
  GiftCardSellSubmissionResult,
  SubmitGiftCardSellInput,
} from "./giftcards/types.js";
export { GiftCardProcessorBase } from "./giftcards/adapter.js";

export type {
  BillerAdapter,
  BillerCatalogItem,
  PayBillInput,
  PayBillResult,
} from "./billers/types.js";
export { BillerBaseAdapter } from "./billers/adapter.js";

export type {
  CardProgramAdapter,
  CardStatus,
  FreezeCardInput,
  FreezeCardResult,
  IssueVirtualCardInput,
  IssueVirtualCardResult,
  ResolveThreeDsInput,
  SetCardPinInput,
  SetCardPinResult,
  SetSpendControlsInput,
  SpendControlsResult,
  ThreeDsChallengeInput,
  ThreeDsChallengeResult,
  TopUpCardInput,
  TopUpCardResult,
} from "./cards/types.js";
export { CardProgramBaseAdapter } from "./cards/adapter.js";

export { MockNigeriaFiatAdapter } from "./mocks/mock-ng-fiat.js";
export { MockGhanaFiatAdapter } from "./mocks/mock-gh-fiat.js";
export { MockCustodianAdapter } from "./mocks/mock-custodian.js";
export { MockUsdRailAdapter } from "./mocks/mock-usd-rail.js";
export {
  MockGiftCardProcessor,
  mockGiftCardFraudDecision,
  mockGiftCardRiskScore,
} from "./mocks/mock-giftcards.js";
export { MockBillerAdapter } from "./mocks/mock-billers.js";
export { MockCardProgramAdapter } from "./mocks/mock-card-program.js";

export type {
  CreateExpansionVaInput,
  ExpansionCorridorAdapter,
  ExpansionNameEnquiryInput,
  ExpansionNameEnquiryResult,
  ExpansionPayoutInput,
  ExpansionPayoutResult,
  ExpansionVaResult,
} from "./corridors/types.js";
export {
  MockExpansionCorridorAdapter,
  createExpansionCorridorAdapter,
} from "./mocks/mock-expansion-corridors.js";

import type { LaunchCountry } from "@bitajo/shared";
import type { FiatRailAdapter } from "./fiat/types.js";
import type { CustodianAdapter } from "./custodian/types.js";
import type { UsdRailAdapter } from "./usd/types.js";
import type { GiftCardProcessorAdapter } from "./giftcards/types.js";
import type { BillerAdapter } from "./billers/types.js";
import type { CardProgramAdapter } from "./cards/types.js";
import { MockNigeriaFiatAdapter } from "./mocks/mock-ng-fiat.js";
import { MockGhanaFiatAdapter } from "./mocks/mock-gh-fiat.js";
import { MockCustodianAdapter } from "./mocks/mock-custodian.js";
import { MockUsdRailAdapter } from "./mocks/mock-usd-rail.js";
import { MockGiftCardProcessor } from "./mocks/mock-giftcards.js";
import { MockBillerAdapter } from "./mocks/mock-billers.js";
import { MockCardProgramAdapter } from "./mocks/mock-card-program.js";

export function createFiatAdapter(country: LaunchCountry, mode = "mock"): FiatRailAdapter {
  if (mode !== "mock") {
    throw new Error(`Fiat adapter mode "${mode}" is not configured — Phase 1 ships mocks only`);
  }
  return country === "NG" ? new MockNigeriaFiatAdapter() : new MockGhanaFiatAdapter();
}

export function createCustodianAdapter(mode = "mock"): CustodianAdapter {
  if (mode !== "mock") {
    throw new Error(`Custodian mode "${mode}" is not configured — Phase 1 ships mocks only`);
  }
  return new MockCustodianAdapter();
}

export function createUsdRailAdapter(mode = "mock"): UsdRailAdapter {
  if (mode !== "mock") {
    throw new Error(`USD rail mode "${mode}" is not configured — Phase 2 ships mocks only`);
  }
  return new MockUsdRailAdapter();
}

export function createGiftCardProcessor(mode = "mock"): GiftCardProcessorAdapter {
  if (mode !== "mock") {
    throw new Error(`Gift-card mode "${mode}" is not configured — Phase 2 ships mocks only`);
  }
  return new MockGiftCardProcessor();
}

export function createBillerAdapter(mode = "mock"): BillerAdapter {
  if (mode !== "mock") {
    throw new Error(`Biller mode "${mode}" is not configured — Phase 2 ships mocks only`);
  }
  return new MockBillerAdapter();
}

/** Singleton-ish mock so card state persists across API calls in-process */
let cardProgramSingleton: MockCardProgramAdapter | null = null;

export function createCardProgramAdapter(mode = "mock"): CardProgramAdapter {
  if (mode !== "mock") {
    throw new Error(`Card program mode "${mode}" is not configured — Phase 2 ships mocks only`);
  }
  if (!cardProgramSingleton) {
    cardProgramSingleton = new MockCardProgramAdapter();
  }
  return cardProgramSingleton;
}
