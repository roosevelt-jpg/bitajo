import type { LaunchCountry } from "@bitajo/shared";
import { BillerBaseAdapter } from "../billers/adapter.js";
import type {
  BillerCatalogItem,
  PayBillInput,
  PayBillResult,
} from "../billers/types.js";

const NG_BILLERS: BillerCatalogItem[] = [
  {
    billerId: "ng-mtn-airtime",
    name: "MTN Airtime",
    category: "airtime",
    countryCode: "NG",
    assetCode: "NGN",
    minAmountMinor: 100_00n,
    maxAmountMinor: 50_000_00n,
  },
  {
    billerId: "ng-airtel-data",
    name: "Airtel Data",
    category: "data",
    countryCode: "NG",
    assetCode: "NGN",
    minAmountMinor: 200_00n,
    maxAmountMinor: 20_000_00n,
  },
  {
    billerId: "ng-ikedc",
    name: "IKEDC Electricity",
    category: "electricity",
    countryCode: "NG",
    assetCode: "NGN",
    minAmountMinor: 500_00n,
    maxAmountMinor: 200_000_00n,
  },
  {
    billerId: "ng-dstv",
    name: "DStv Cable",
    category: "cable",
    countryCode: "NG",
    assetCode: "NGN",
    minAmountMinor: 1_000_00n,
    maxAmountMinor: 100_000_00n,
  },
];

const GH_BILLERS: BillerCatalogItem[] = [
  {
    billerId: "gh-mtn-airtime",
    name: "MTN Ghana Airtime",
    category: "airtime",
    countryCode: "GH",
    assetCode: "GHS",
    minAmountMinor: 100n,
    maxAmountMinor: 500_00n,
  },
  {
    billerId: "gh-vodafone-data",
    name: "Telecel Data",
    category: "data",
    countryCode: "GH",
    assetCode: "GHS",
    minAmountMinor: 200n,
    maxAmountMinor: 300_00n,
  },
  {
    billerId: "gh-ecg",
    name: "ECG Electricity",
    category: "electricity",
    countryCode: "GH",
    assetCode: "GHS",
    minAmountMinor: 500n,
    maxAmountMinor: 2_000_00n,
  },
  {
    billerId: "gh-gotv",
    name: "GOtv Cable",
    category: "cable",
    countryCode: "GH",
    assetCode: "GHS",
    minAmountMinor: 1_000n,
    maxAmountMinor: 1_000_00n,
  },
];

export class MockBillerAdapter extends BillerBaseAdapter {
  readonly provider = "mock-billers";

  async listBillers(countryCode: LaunchCountry): Promise<BillerCatalogItem[]> {
    return countryCode === "NG" ? [...NG_BILLERS] : [...GH_BILLERS];
  }

  async payBill(input: PayBillInput): Promise<PayBillResult> {
    const catalog = await this.listBillers(input.countryCode);
    const biller = catalog.find((b) => b.billerId === input.billerId);
    if (!biller) {
      return {
        provider: this.provider,
        providerRef: `bill-fail-${input.idempotencyKey}`,
        status: "failed",
        message: "Unknown biller",
      };
    }
    if (
      input.amountMinor < biller.minAmountMinor ||
      input.amountMinor > biller.maxAmountMinor
    ) {
      return {
        provider: this.provider,
        providerRef: `bill-fail-${input.idempotencyKey}`,
        status: "failed",
        message: "Amount out of range",
      };
    }
    const token =
      biller.category === "electricity" || biller.category === "data"
        ? `TOK-${input.idempotencyKey.slice(0, 10).toUpperCase()}`
        : undefined;
    return {
      provider: this.provider,
      providerRef: `bill-${input.idempotencyKey}`,
      status: "submitted",
      token,
      message: `Mock payment to ${biller.name}`,
    };
  }
}
