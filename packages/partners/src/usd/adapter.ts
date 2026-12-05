import { createHmac, timingSafeEqual } from "node:crypto";
import type {
  CreateUsdReceiveAccountInput,
  CreditUsdInboundInput,
  CreditUsdInboundResult,
  UsdRailAdapter,
  UsdReceiveAccountResult,
  VerifyUsdWebhookInput,
} from "./types.js";

/** Abstract USD rail — live keys never in repo. */
export abstract class UsdRailBaseAdapter implements UsdRailAdapter {
  abstract readonly provider: string;

  abstract createReceiveAccount(
    input: CreateUsdReceiveAccountInput,
  ): Promise<UsdReceiveAccountResult>;

  abstract simulateInbound?(
    input: CreditUsdInboundInput,
  ): Promise<CreditUsdInboundResult>;

  verifyWebhookSignature(input: VerifyUsdWebhookInput): boolean {
    const expected = createHmac("sha256", input.secret)
      .update(input.rawBody)
      .digest("hex");
    const provided = input.signatureHeader.replace(/^sha256=/, "");
    try {
      return timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
    } catch {
      return false;
    }
  }
}
