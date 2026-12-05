import { NigeriaFiatAdapter } from "../fiat/ng-adapter.js";
import type {
  CreateVirtualAccountInput,
  InitiatePayoutInput,
  NameEnquiryInput,
  NameEnquiryResult,
  PayoutResult,
  VirtualAccountResult,
} from "../fiat/types.js";

export class MockNigeriaFiatAdapter extends NigeriaFiatAdapter {
  readonly provider = "mock-ng-fiat";

  async createVirtualAccount(input: CreateVirtualAccountInput): Promise<VirtualAccountResult> {
    const suffix = input.userId.replace(/\W/g, "").slice(-8).padStart(8, "0");
    return {
      provider: this.provider,
      accountNumber: `90${suffix}`.slice(0, 10),
      bankName: "Bitajo Mock Bank NG",
      accountName: input.accountName,
      providerRef: `ng-va-${input.userId}`,
    };
  }

  async nameEnquiry(input: NameEnquiryInput): Promise<NameEnquiryResult> {
    return {
      accountName: "MOCK BENEFICIARY NG",
      bankCode: input.bankCode,
      accountNumber: input.accountNumber,
      matched: true,
    };
  }

  async initiatePayout(input: InitiatePayoutInput): Promise<PayoutResult> {
    return {
      provider: this.provider,
      providerRef: `ng-po-${input.idempotencyKey}`,
      status: "submitted",
    };
  }
}
