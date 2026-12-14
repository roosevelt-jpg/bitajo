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
    const upper = country.toUpperCase();
    const countryCode = (
      ["NG", "GH", "KE", "ZA", "UG", "RW"].includes(upper) ? upper : "NG"
    ) as "NG" | "GH" | "KE" | "ZA" | "UG" | "RW";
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

  @Post("usd")
  async usd(
    @Headers("x-signature") signature: string | undefined,
    @Headers("increase-webhook-signature") increaseSignature: string | undefined,
    @Body() body: Record<string, unknown>,
    @Req() req: Request & { rawBody?: Buffer },
  ) {
    const data =
      body.data && typeof body.data === "object"
        ? (body.data as Record<string, unknown>)
        : {};
    const providerEventId = String(
      body.id ?? body.event_id ?? data.id ?? `usd-${Date.now()}`,
    );
    const rawBody = req.rawBody?.toString("utf8") ?? JSON.stringify(body);
    return this.webhooks.ingestUsd({
      providerEventId,
      rawBody,
      signatureHeader: increaseSignature ?? signature ?? "",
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
