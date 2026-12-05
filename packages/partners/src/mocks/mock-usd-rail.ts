import { UsdRailBaseAdapter } from "../usd/adapter.js";
import type {
  CreateUsdReceiveAccountInput,
  CreditUsdInboundInput,
  CreditUsdInboundResult,
  UsdReceiveAccountResult,
} from "../usd/types.js";

export class MockUsdRailAdapter extends UsdRailBaseAdapter {
  readonly provider = "mock-usd-rail";

  async createReceiveAccount(
    input: CreateUsdReceiveAccountInput,
  ): Promise<UsdReceiveAccountResult> {
    const suffix = input.userId.replace(/\W/g, "").slice(-8).padStart(8, "0");
    return {
      provider: this.provider,
      providerRef: `usd-ra-${input.userId}`,
      accountNumber: `8${suffix}`.slice(0, 10),
      routingNumber: "021000021",
      bankName: "Bitajo Mock USD Sponsor",
      accountName: input.accountName,
      swiftCode: "BITAJOUS33",
      currency: "USD",
    };
  }

  async simulateInbound(
    input: CreditUsdInboundInput,
  ): Promise<CreditUsdInboundResult> {
    return {
      provider: this.provider,
      providerEventId: `usd-in-${input.providerRef}`,
      status: "received",
      amountMinor: input.amountMinor,
    };
  }
}
