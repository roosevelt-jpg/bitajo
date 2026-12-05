import type { ExpansionCountry, ExpansionFiatAsset } from "@bitajo/shared";
import { EXPANSION_HOME_FIAT } from "@bitajo/shared";
import type {
  CreateExpansionVaInput,
  ExpansionCorridorAdapter,
  ExpansionNameEnquiryInput,
  ExpansionNameEnquiryResult,
  ExpansionPayoutInput,
  ExpansionPayoutResult,
  ExpansionVaResult,
} from "../corridors/types.js";
import { resolvePartnerMode } from "../mode.js";

export class MockExpansionCorridorAdapter implements ExpansionCorridorAdapter {
  readonly provider: string;
  readonly countryCode: ExpansionCountry;
  readonly assetCode: ExpansionFiatAsset;

  constructor(countryCode: ExpansionCountry) {
    this.countryCode = countryCode;
    this.assetCode = EXPANSION_HOME_FIAT[countryCode];
    this.provider = `mock-${countryCode.toLowerCase()}-fiat`;
  }

  async createVirtualAccount(input: CreateExpansionVaInput): Promise<ExpansionVaResult> {
    const suffix = input.userId.replace(/\W/g, "").slice(-8).padStart(8, "0");
    return {
      provider: this.provider,
      accountNumber: `${this.countryCode}${suffix}`.slice(0, 12),
      bankName: `Bitajo Mock Bank ${this.countryCode}`,
      accountName: input.accountName,
      providerRef: `${this.countryCode.toLowerCase()}-va-${input.userId}`,
      currency: this.assetCode,
    };
  }

  async nameEnquiry(
    input: ExpansionNameEnquiryInput,
  ): Promise<ExpansionNameEnquiryResult> {
    return {
      accountName: `MOCK BENEFICIARY ${this.countryCode}`,
      bankCode: input.bankCode,
      accountNumber: input.accountNumber,
      matched: true,
    };
  }

  async initiatePayout(input: ExpansionPayoutInput): Promise<ExpansionPayoutResult> {
    return {
      provider: this.provider,
      providerRef: `${this.countryCode.toLowerCase()}-po-${input.idempotencyKey}`,
      status: "submitted",
      message: `Scaffolded ${this.assetCode} payout (enable corridor flag to go live)`,
    };
  }
}

export function createExpansionCorridorAdapter(
  country: ExpansionCountry,
  mode = process.env.EXPANSION_ADAPTER_MODE,
): ExpansionCorridorAdapter {
  const resolved = resolvePartnerMode(mode);
  if (resolved === "live") {
    throw new Error(
      `Expansion corridor live mode is not configured — keep PARTNERS_MODE=mock or EXPANSION_ADAPTER_MODE=mock`,
    );
  }
  return new MockExpansionCorridorAdapter(country);
}
