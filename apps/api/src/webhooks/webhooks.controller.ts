import { Body, Controller, Headers, Param, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { WebhooksService } from "./webhooks.service";
import { Public } from "../auth/decorators/public.decorator";

@Public()
@Controller("webhooks")
export class WebhooksController {
  constructor(private readonly webhooks: WebhooksService) {}

  @Post("fiat/:country")
  async fiat(
    @Param("country") country: string,
    @Headers("x-signature") signature: string | undefined,
    @Headers("x-paystack-signature") paystackSignature: string | undefined,
    @Body() body: Record<string, unknown>,
    @Req() req: Request & { rawBody?: Buffer },
  ) {
    const countryCode = country.toUpperCase() === "GH" ? "GH" : "NG";
    const data =
      body.data && typeof body.data === "object"
        ? (body.data as Record<string, unknown>)
        : {};
    const providerEventId = String(
      body.event_id ?? data.id ?? data.reference ?? body.id ?? `evt-${Date.now()}`,
    );
    const rawBody = req.rawBody?.toString("utf8") ?? JSON.stringify(body);
    return this.webhooks.ingestFiat({
      countryCode,
      providerEventId,
      rawBody,
      signatureHeader: paystackSignature ?? signature ?? "",
      payload: body,
    });
  }

  @Post("crypto")
  async crypto(
    @Headers("x-signature") signature: string | undefined,
    @Headers("fireblocks-signature") fireblocksSignature: string | undefined,
    @Body() body: Record<string, unknown>,
    @Req() req: Request & { rawBody?: Buffer },
  ) {
    const data =
      body.data && typeof body.data === "object"
        ? (body.data as Record<string, unknown>)
        : {};
    const providerEventId = String(
      body.event_id ?? data.id ?? body.id ?? `crypto-${Date.now()}`,
    );
    const rawBody = req.rawBody?.toString("utf8") ?? JSON.stringify(body);
    return this.webhooks.ingestCrypto({
      providerEventId,
      rawBody,
      signatureHeader: fireblocksSignature ?? signature ?? "",
      payload: body,
    });
  }

  @Post("kyc")
  async kyc(
    @Headers("x-signature") signature: string | undefined,
    @Headers("x-youverify-signature") youverifySignature: string | undefined,
    @Body() body: Record<string, unknown>,
    @Req() req: Request & { rawBody?: Buffer },
  ) {
    const data =
      body.data && typeof body.data === "object"
        ? (body.data as Record<string, unknown>)
        : {};
    const providerEventId = String(
      body.event_id ?? data.id ?? body.id ?? `kyc-${Date.now()}`,
    );
    const rawBody = req.rawBody?.toString("utf8") ?? JSON.stringify(body);
    return this.webhooks.ingestKyc({
      providerEventId,
      rawBody,
      signatureHeader: youverifySignature ?? signature ?? "",
      payload: body,
    });
  }
}
