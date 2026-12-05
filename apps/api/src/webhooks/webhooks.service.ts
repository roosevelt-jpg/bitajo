import { Injectable, UnauthorizedException } from "@nestjs/common";
import { createFiatAdapter, createCustodianAdapter } from "@bitajo/partners";
import type { CountryCode } from "@bitajo/db";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../common/audit/audit.service";

@Injectable()
export class WebhooksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async ingestFiat(input: {
    countryCode: CountryCode;
    providerEventId: string;
    rawBody: string;
    signatureHeader: string;
    payload: Record<string, unknown>;
  }) {
    const secret =
      input.countryCode === "NG"
        ? process.env.WEBHOOK_SECRET_NGN ?? ""
        : process.env.WEBHOOK_SECRET_GHS ?? "";
    const adapter = createFiatAdapter(
      input.countryCode === "NG" ? "NG" : "GH",
      process.env.FIAT_ADAPTER_MODE ?? "mock",
    );
    const valid = adapter.verifyWebhookSignature({
      rawBody: input.rawBody,
      signatureHeader: input.signatureHeader,
      secret,
    });

    const existing = await this.prisma.webhookEvent.findUnique({
      where: {
        provider_providerEventId: {
          provider: adapter.provider,
          providerEventId: input.providerEventId,
        },
      },
    });
    if (existing) {
      return { status: "DUPLICATE" as const, id: existing.id };
    }

    if (!valid && process.env.NODE_ENV === "production") {
      throw new UnauthorizedException("Invalid webhook signature");
    }

    const event = await this.prisma.webhookEvent.create({
      data: {
        provider: adapter.provider,
        providerEventId: input.providerEventId,
        countryCode: input.countryCode,
        payload: input.payload,
        signatureValid: valid,
        status: "PROCESSED",
        processedAt: new Date(),
      },
    });

    await this.audit.record({
      action: "webhook.fiat.processed",
      entityType: "webhook_event",
      entityId: event.id,
      metadata: { countryCode: input.countryCode, providerEventId: input.providerEventId },
    });

    return { status: "PROCESSED" as const, id: event.id, signatureValid: valid };
  }

  async ingestCrypto(input: {
    providerEventId: string;
    rawBody: string;
    signatureHeader: string;
    payload: Record<string, unknown>;
  }) {
    const custodian = createCustodianAdapter(process.env.CUSTODIAN_ADAPTER_MODE ?? "mock");
    const secret = process.env.WEBHOOK_SECRET_CRYPTO ?? "";
    const valid = custodian.verifyWebhookSignature({
      rawBody: input.rawBody,
      signatureHeader: input.signatureHeader,
      secret,
    });

    const existing = await this.prisma.webhookEvent.findUnique({
      where: {
        provider_providerEventId: {
          provider: custodian.provider,
          providerEventId: input.providerEventId,
        },
      },
    });
    if (existing) {
      return { status: "DUPLICATE" as const, id: existing.id };
    }

    if (!valid && process.env.NODE_ENV === "production") {
      throw new UnauthorizedException("Invalid webhook signature");
    }

    const event = await this.prisma.webhookEvent.create({
      data: {
        provider: custodian.provider,
        providerEventId: input.providerEventId,
        payload: input.payload,
        signatureValid: valid,
        status: "PROCESSED",
        processedAt: new Date(),
      },
    });

    await this.audit.record({
      action: "webhook.crypto.processed",
      entityType: "webhook_event",
      entityId: event.id,
      metadata: { providerEventId: input.providerEventId },
    });

    return { status: "PROCESSED" as const, id: event.id, signatureValid: valid };
  }
}
