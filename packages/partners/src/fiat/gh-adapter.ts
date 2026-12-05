import { createHmac, timingSafeEqual } from "node:crypto";
import type { FiatRailAdapter } from "./types.js";
import type {
  CreateVirtualAccountInput,
  InitiatePayoutInput,
  NameEnquiryInput,
  NameEnquiryResult,
  PayoutResult,
  VerifyWebhookInput,
  VirtualAccountResult,
} from "./types.js";

/** Ghana fiat rail interface (partner collection + bank transfer). Live keys never in repo. */
export abstract class GhanaFiatAdapter implements FiatRailAdapter {
  abstract readonly provider: string;
  readonly countryCode = "GH" as const;

  abstract createVirtualAccount(input: CreateVirtualAccountInput): Promise<VirtualAccountResult>;
  abstract nameEnquiry(input: NameEnquiryInput): Promise<NameEnquiryResult>;
  abstract initiatePayout(input: InitiatePayoutInput): Promise<PayoutResult>;

  verifyWebhookSignature(input: VerifyWebhookInput): boolean {
    const expected = createHmac("sha256", input.secret).update(input.rawBody).digest("hex");
    const provided = input.signatureHeader.replace(/^sha256=/, "");
    try {
      return timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
    } catch {
      return false;
    }
  }
}
