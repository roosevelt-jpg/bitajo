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

export { MockNigeriaFiatAdapter } from "./mocks/mock-ng-fiat.js";
export { MockGhanaFiatAdapter } from "./mocks/mock-gh-fiat.js";
export { MockCustodianAdapter } from "./mocks/mock-custodian.js";

import type { LaunchCountry } from "@bitajo/shared";
import type { FiatRailAdapter } from "./fiat/types.js";
import type { CustodianAdapter } from "./custodian/types.js";
import { MockNigeriaFiatAdapter } from "./mocks/mock-ng-fiat.js";
import { MockGhanaFiatAdapter } from "./mocks/mock-gh-fiat.js";
import { MockCustodianAdapter } from "./mocks/mock-custodian.js";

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
