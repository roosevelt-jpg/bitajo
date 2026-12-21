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
  GiftCardBuyInput,
  GiftCardBuyResult,
  GiftCardBuyStubInput,
  GiftCardBuyStubResult,
  GiftCardCatalogItem,
  GiftCardCatalogQuery,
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

export type {
  KycIdType,
  KycVendorAdapter,
  KycVendorDecisionStatus,
  KycVendorStatusResult,
  KycVendorSubmitResult,
  MappedKycWebhook,
  SubmitKycIdentityInput,
  VerifyKycWebhookInput,
} from "./kyc/types.js";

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
export { MockKycVendorAdapter } from "./mocks/mock-kyc.js";

export type {
  CreateExpansionVaInput,
  ExpansionCorridorAdapter,
  ExpansionNameEnquiryInput,
  ExpansionNameEnquiryResult,
  ExpansionPayoutInput,
  ExpansionPayoutResult,
  ExpansionVaResult,
} from "./corridors/types.js";
export { MockExpansionCorridorAdapter } from "./mocks/mock-expansion-corridors.js";

export {
  PaystackNigeriaFiatAdapter,
  PaystackGhanaFiatAdapter,
  mapPaystackWebhookPayload,
  resolvePaystackWebhookSecret,
} from "./live/paystack-fiat.js";
export {
  FireblocksStyleCustodianAdapter,
  mapFireblocksWebhookPayload,
} from "./live/fireblocks-custodian.js";
export { HttpCardProgramAdapter } from "./live/http-card-program.js";
export { ReloadlyGiftCardAdapter } from "./live/reloadly-giftcards.js";
export { CardtonicSellClient } from "./live/cardtonic-sell.js";
export { LiveGiftCardProcessor } from "./live/live-giftcards.js";
export { LithicCardProgramAdapter } from "./live/lithic-cards.js";
export { HttpUsdRailAdapter } from "./live/http-usd-rail.js";
export { IncreaseUsdRailAdapter, mapUsdWebhookPayload } from "./live/increase-usd-rail.js";
export { HttpBillerAdapter } from "./live/http-billers.js";
export { FlutterwaveBillerAdapter } from "./live/flutterwave-billers.js";
export { HttpExpansionCorridorAdapter } from "./live/http-expansion.js";
export { FlutterwaveExpansionCorridorAdapter } from "./live/flutterwave-expansion.js";
export { CoinGeckoCryptoQuoteAdapter } from "./live/coingecko-crypto-quotes.js";
export { YouverifyKycAdapter } from "./live/youverify-kyc.js";
export { resolvePartnerMode, type PartnerMode } from "./mode.js";
export { PartnerHttpError } from "./live/http.js";
export {
  isPartnerUnavailableError,
  partnerUnavailableMessage,
} from "./unavailable.js";

export type { FxPair, FxRateAdapter, FxRateQuote, UsdRateTable } from "./fx/types.js";
export { rateScaledFromUsdTable } from "./fx/types.js";
export { MockFxRateAdapter } from "./mocks/mock-fx.js";
export { MockCryptoQuoteAdapter } from "./mocks/mock-crypto-quotes.js";
export type {
  CryptoQuote,
  CryptoQuoteAdapter,
  CryptoQuotePair,
} from "./crypto-quotes/types.js";
export type {
  KycScreeningHit,
  KycScreeningResult,
  ScreenKycSubjectInput,
} from "./kyc/types.js";
export { HttpFxRateAdapter } from "./live/http-fx.js";
export {
  OpenExchangeRatesFxAdapter,
  FixerStyleFxRateAdapter,
} from "./live/open-exchange-rates-fx.js";

import type { ExpansionCountry, LaunchCountry } from "@bitajo/shared";
import type { FiatRailAdapter } from "./fiat/types.js";
import type { CustodianAdapter } from "./custodian/types.js";
import type { UsdRailAdapter } from "./usd/types.js";
import type { GiftCardProcessorAdapter } from "./giftcards/types.js";
import type { BillerAdapter } from "./billers/types.js";
import type { CardProgramAdapter } from "./cards/types.js";
import type { ExpansionCorridorAdapter } from "./corridors/types.js";
import type { FxRateAdapter } from "./fx/types.js";
import type { KycVendorAdapter } from "./kyc/types.js";
import { MockNigeriaFiatAdapter } from "./mocks/mock-ng-fiat.js";
import { MockGhanaFiatAdapter } from "./mocks/mock-gh-fiat.js";
import { MockCustodianAdapter } from "./mocks/mock-custodian.js";
import { MockUsdRailAdapter } from "./mocks/mock-usd-rail.js";
import { MockGiftCardProcessor } from "./mocks/mock-giftcards.js";
import { MockBillerAdapter } from "./mocks/mock-billers.js";
import { MockCardProgramAdapter } from "./mocks/mock-card-program.js";
import { MockExpansionCorridorAdapter } from "./mocks/mock-expansion-corridors.js";
import { MockFxRateAdapter } from "./mocks/mock-fx.js";
import { MockKycVendorAdapter } from "./mocks/mock-kyc.js";
import { PaystackNigeriaFiatAdapter, PaystackGhanaFiatAdapter } from "./live/paystack-fiat.js";
import { FireblocksStyleCustodianAdapter } from "./live/fireblocks-custodian.js";
import { LiveGiftCardProcessor } from "./live/live-giftcards.js";
import { LithicCardProgramAdapter } from "./live/lithic-cards.js";
import { HttpUsdRailAdapter } from "./live/http-usd-rail.js";
import { IncreaseUsdRailAdapter } from "./live/increase-usd-rail.js";
import { HttpBillerAdapter } from "./live/http-billers.js";
import { FlutterwaveBillerAdapter } from "./live/flutterwave-billers.js";
import { HttpExpansionCorridorAdapter } from "./live/http-expansion.js";
import { FlutterwaveExpansionCorridorAdapter } from "./live/flutterwave-expansion.js";
import { CoinGeckoCryptoQuoteAdapter } from "./live/coingecko-crypto-quotes.js";
import { MockCryptoQuoteAdapter } from "./mocks/mock-crypto-quotes.js";
import type { CryptoQuoteAdapter } from "./crypto-quotes/types.js";
import { HttpFxRateAdapter } from "./live/http-fx.js";
import {
  OpenExchangeRatesFxAdapter,
  FixerStyleFxRateAdapter,
} from "./live/open-exchange-rates-fx.js";
import { YouverifyKycAdapter } from "./live/youverify-kyc.js";
import { resolvePartnerMode } from "./mode.js";

export function createFiatAdapter(
  country: LaunchCountry,
  mode = process.env.FIAT_ADAPTER_MODE,
): FiatRailAdapter {
  const resolved = resolvePartnerMode(mode);
  if (resolved === "live") {
    return country === "NG"
      ? new PaystackNigeriaFiatAdapter()
      : new PaystackGhanaFiatAdapter();
  }
  return country === "NG" ? new MockNigeriaFiatAdapter() : new MockGhanaFiatAdapter();
}

export function createCustodianAdapter(
  mode = process.env.CUSTODIAN_ADAPTER_MODE,
): CustodianAdapter {
  const resolved = resolvePartnerMode(mode);
  if (resolved === "live") {
    return new FireblocksStyleCustodianAdapter();
  }
  return new MockCustodianAdapter();
}

export function createUsdRailAdapter(mode = process.env.USD_ADAPTER_MODE): UsdRailAdapter {
  const resolved = resolvePartnerMode(mode);
  if (resolved === "live") {
    const provider = (process.env.USD_PROVIDER ?? "").trim().toLowerCase();
    if (provider === "increase" || process.env.INCREASE_API_KEY?.trim()) {
      return new IncreaseUsdRailAdapter();
    }
    return new HttpUsdRailAdapter();
  }
  return new MockUsdRailAdapter();
}

export function createGiftCardProcessor(
  mode = process.env.GIFTCARD_ADAPTER_MODE,
): GiftCardProcessorAdapter {
  const resolved = resolvePartnerMode(mode);
  if (resolved === "live") {
    // Fail-closed: requires RELOADLY_* (buy) + CARDTONIC_API_KEY (sell).
    return new LiveGiftCardProcessor();
  }
  return new MockGiftCardProcessor();
}

export function createBillerAdapter(mode = process.env.BILLER_ADAPTER_MODE): BillerAdapter {
  const resolved = resolvePartnerMode(mode);
  if (resolved === "live") {
    const provider = (process.env.BILLER_PROVIDER ?? "flutterwave").trim().toLowerCase();
    if (provider === "http" || provider === "generic") {
      return new HttpBillerAdapter();
    }
    return new FlutterwaveBillerAdapter();
  }
  return new MockBillerAdapter();
}

export function createCryptoQuoteAdapter(
  mode = process.env.CRYPTO_QUOTE_ADAPTER_MODE,
): CryptoQuoteAdapter {
  const resolved = resolvePartnerMode(mode);
  if (resolved === "live") {
    return new CoinGeckoCryptoQuoteAdapter();
  }
  return new MockCryptoQuoteAdapter();
}

export function createExpansionCorridorAdapter(
  country: ExpansionCountry,
  mode = process.env.EXPANSION_ADAPTER_MODE,
): ExpansionCorridorAdapter {
  const resolved = resolvePartnerMode(mode);
  if (resolved === "live") {
    const provider = (process.env.EXPANSION_PROVIDER ?? "").trim().toLowerCase();
    if (provider === "http" || provider === "generic") {
      return new HttpExpansionCorridorAdapter(country);
    }
    if (process.env.FLUTTERWAVE_SECRET_KEY?.trim() || provider === "flutterwave") {
      return new FlutterwaveExpansionCorridorAdapter(country);
    }
    return new HttpExpansionCorridorAdapter(country);
  }
  return new MockExpansionCorridorAdapter(country);
}

let cardProgramSingleton: CardProgramAdapter | null = null;
let cardProgramMode: string | null = null;

export function createCardProgramAdapter(
  mode = process.env.CARD_ADAPTER_MODE,
): CardProgramAdapter {
  const resolved = resolvePartnerMode(mode);
  if (cardProgramSingleton && cardProgramMode === resolved) {
    return cardProgramSingleton;
  }
  cardProgramMode = resolved;
  cardProgramSingleton =
    resolved === "live" ? new LithicCardProgramAdapter() : new MockCardProgramAdapter();
  return cardProgramSingleton;
}

/** Test helper — clears card adapter singleton between mode flips */
export function resetCardProgramAdapterForTests(): void {
  cardProgramSingleton = null;
  cardProgramMode = null;
}

export function createFxRateAdapter(
  mode = process.env.FX_ADAPTER_MODE,
): FxRateAdapter {
  const resolved = resolvePartnerMode(mode);
  if (resolved === "live") {
    const provider = (process.env.FX_PROVIDER ?? "openexchangerates")
      .trim()
      .toLowerCase();
    if (provider === "http" || provider === "generic") {
      return new HttpFxRateAdapter();
    }
    if (provider === "fixer" || provider === "currencylayer") {
      return new FixerStyleFxRateAdapter();
    }
    // Primary: Open Exchange Rates
    return new OpenExchangeRatesFxAdapter();
  }
  return new MockFxRateAdapter();
}

export function createKycVendorAdapter(
  mode = process.env.KYC_ADAPTER_MODE,
): KycVendorAdapter {
  const resolved = resolvePartnerMode(mode);
  if (resolved === "live") {
    return new YouverifyKycAdapter();
  }
  return new MockKycVendorAdapter();
}
