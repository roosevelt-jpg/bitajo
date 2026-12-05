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
    @Body() body: Record<string, unknown>,
    @Req() req: Request & { rawBody?: Buffer },
  ) {
    const countryCode = country.toUpperCase() === "GH" ? "GH" : "NG";
    const providerEventId = String(body.event_id ?? body.id ?? `evt-${Date.now()}`);
    const rawBody = req.rawBody?.toString("utf8") ?? JSON.stringify(body);
    return this.webhooks.ingestFiat({
      countryCode,
      providerEventId,
      rawBody,
      signatureHeader: signature ?? "",
      payload: body,
    });
  }

  @Post("crypto")
  async crypto(
    @Headers("x-signature") signature: string | undefined,
    @Body() body: Record<string, unknown>,
    @Req() req: Request & { rawBody?: Buffer },
  ) {
    const providerEventId = String(body.event_id ?? body.id ?? `crypto-${Date.now()}`);
    const rawBody = req.rawBody?.toString("utf8") ?? JSON.stringify(body);
    return this.webhooks.ingestCrypto({
      providerEventId,
      rawBody,
      signatureHeader: signature ?? "",
      payload: body,
    });
  }
}
