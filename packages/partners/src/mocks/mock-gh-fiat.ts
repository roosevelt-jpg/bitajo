import { GhanaFiatAdapter } from "../fiat/gh-adapter.js";
import type {
  CreateVirtualAccountInput,
  InitiatePayoutInput,
  NameEnquiryInput,
  NameEnquiryResult,
  PayoutResult,
  VirtualAccountResult,
} from "../fiat/types.js";

export class MockGhanaFiatAdapter extends GhanaFiatAdapter {
  readonly provider = "mock-gh-fiat";

  async createVirtualAccount(input: CreateVirtualAccountInput): Promise<VirtualAccountResult> {
    const suffix = input.userId.replace(/\W/g, "").slice(-8).padStart(8, "0");
    return {
      provider: this.provider,
      accountNumber: `10${suffix}`.slice(0, 13),
      bankName: "Bitajo Mock Bank GH",
      accountName: input.accountName,
      providerRef: `gh-va-${input.userId}`,
    };
  }

  async nameEnquiry(input: NameEnquiryInput): Promise<NameEnquiryResult> {
    return {
      accountName: "MOCK BENEFICIARY GH",
      bankCode: input.bankCode,
      accountNumber: input.accountNumber,
      matched: true,
    };
  }

  async initiatePayout(input: InitiatePayoutInput): Promise<PayoutResult> {
    return {
      provider: this.provider,
      providerRef: `gh-po-${input.idempotencyKey}`,
      status: "submitted",
    };
  }
}
