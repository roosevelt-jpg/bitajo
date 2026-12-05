import type { BillerCategory, LaunchCountry } from "@bitajo/shared";

export interface BillerCatalogItem {
  billerId: string;
  name: string;
  category: BillerCategory;
  countryCode: LaunchCountry;
  assetCode: "NGN" | "GHS";
  minAmountMinor: bigint;
  maxAmountMinor: bigint;
}

export interface PayBillInput {
  idempotencyKey: string;
  userId: string;
  countryCode: LaunchCountry;
  billerId: string;
  customerRef: string;
  amountMinor: bigint;
  assetCode: "NGN" | "GHS";
}

export interface PayBillResult {
  provider: string;
  providerRef: string;
  status: "submitted" | "failed";
  token?: string;
  message?: string;
}

export interface BillerAdapter {
  readonly provider: string;
  listBillers(countryCode: LaunchCountry): Promise<BillerCatalogItem[]>;
  payBill(input: PayBillInput): Promise<PayBillResult>;
}
