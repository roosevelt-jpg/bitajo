import type { LaunchCountry } from "@bitajo/shared";
import type {
  BillerAdapter,
  BillerCatalogItem,
  PayBillInput,
  PayBillResult,
} from "./types.js";

export abstract class BillerBaseAdapter implements BillerAdapter {
  abstract readonly provider: string;
  abstract listBillers(countryCode: LaunchCountry): Promise<BillerCatalogItem[]>;
  abstract payBill(input: PayBillInput): Promise<PayBillResult>;
}
