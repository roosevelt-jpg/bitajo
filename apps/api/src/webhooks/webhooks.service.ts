import { Injectable, UnauthorizedException } from "@nestjs/common";
import { createFiatAdapter, createCustodianAdapter } from "@bitajo/partners";
import { Prisma, type CountryCode } from "@bitajo/db";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../common/audit/audit.service";
import { PaymentsService } from "../payments/payments.service";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import { webhookDedupeStatus } from "../domain/money-rails";
import type { LaunchCountry } from "@bitajo/shared";

@Injectable()
export class WebhooksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly payments: PaymentsService,
    private readonly flags: FeatureFlagsService,
  ) {}

  async ingestFiat(input: {
    countryCode: CountryCode;
    providerEventId: string;
    rawBody: string;
    signatureHeader: string;
    payload: Record<string, unknown>;
  }) {
    const country = input.countryCode as LaunchCountry;
    await this.flags.assertEnabled(
      country === "NG" ? "deposits.ngn" : "deposits.ghs",
      country,
    );

    const secret =
      input.countryCode === "NG"
        ? process.env.WEBHOOK_SECRET_NGN ?? ""
        : process.env.WEBHOOK_SECRET_GHS ?? "";
    const adapter = createFiatAdapter(
      country,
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
    const dedupe = webhookDedupeStatus(existing);
    if (dedupe.duplicate) {
      return { status: "DUPLICATE" as const, id: dedupe.existingId! };
    }

    if (!valid && process.env.NODE_ENV === "production") {
      throw new UnauthorizedException("Invalid webhook signature");
    }

    const event = await this.prisma.webhookEvent.create({
      data: {
        provider: adapter.provider,
        providerEventId: input.providerEventId,
        countryCode: input.countryCode,
        payload: input.payload as Prisma.InputJsonValue,
        signatureValid: valid,
        status: "RECEIVED",
      },
    });

    try {
      const userId = String(input.payload.user_id ?? input.payload.userId ?? "");
      const amountMinor = BigInt(
        String(input.payload.amount_minor ?? input.payload.amountMinor ?? "0"),
      );
      if (userId && amountMinor > 0n) {
        await this.payments.creditFiatDeposit({
          userId,
          amountMinor,
          provider: adapter.provider,
          providerRef: input.providerEventId,
          countryCode: input.countryCode,
          rawPayload: input.payload,
        });
      }

      await this.prisma.webhookEvent.update({
        where: { id: event.id },
        data: { status: "PROCESSED", processedAt: new Date() },
      });

      await this.audit.record({
        action: "webhook.fiat.processed",
        entityType: "webhook_event",
        entityId: event.id,
        metadata: {
          countryCode: input.countryCode,
          providerEventId: input.providerEventId,
        },
      });

      return { status: "PROCESSED" as const, id: event.id, signatureValid: valid };
    } catch (err) {
      await this.prisma.webhookEvent.update({
        where: { id: event.id },
        data: {
          status: "FAILED",
          errorMessage: (err as Error).message,
        },
      });
      throw err;
    }
  }

  async ingestCrypto(input: {
    providerEventId: string;
    rawBody: string;
    signatureHeader: string;
    payload: Record<string, unknown>;
  }) {
    await this.flags.assertEnabled("crypto.deposit");

    const custodian = createCustodianAdapter(
      process.env.CUSTODIAN_ADAPTER_MODE ?? "mock",
    );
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
    const dedupe = webhookDedupeStatus(existing);
    if (dedupe.duplicate) {
      return { status: "DUPLICATE" as const, id: dedupe.existingId! };
    }

    if (!valid && process.env.NODE_ENV === "production") {
      throw new UnauthorizedException("Invalid webhook signature");
    }

    const event = await this.prisma.webhookEvent.create({
      data: {
        provider: custodian.provider,
        providerEventId: input.providerEventId,
        payload: input.payload as Prisma.InputJsonValue,
        signatureValid: valid,
        status: "RECEIVED",
      },
    });

    try {
      const userId = String(input.payload.user_id ?? input.payload.userId ?? "");
      const assetCode = String(
        input.payload.asset_code ?? input.payload.assetCode ?? "USDT",
      ) as "BTC" | "USDT" | "USDC";
      const amountMinor = BigInt(
        String(input.payload.amount_minor ?? input.payload.amountMinor ?? "0"),
      );
      if (userId && amountMinor > 0n && ["BTC", "USDT", "USDC"].includes(assetCode)) {
        await this.payments.creditCryptoDeposit({
          userId,
          assetCode,
          amountMinor,
          provider: custodian.provider,
          providerRef: input.providerEventId,
          rawPayload: input.payload,
        });
      }

      await this.prisma.webhookEvent.update({
        where: { id: event.id },
        data: { status: "PROCESSED", processedAt: new Date() },
      });

      await this.audit.record({
        action: "webhook.crypto.processed",
        entityType: "webhook_event",
        entityId: event.id,
        metadata: { providerEventId: input.providerEventId },
      });

      return { status: "PROCESSED" as const, id: event.id, signatureValid: valid };
    } catch (err) {
      await this.prisma.webhookEvent.update({
        where: { id: event.id },
        data: {
          status: "FAILED",
          errorMessage: (err as Error).message,
        },
      });
      throw err;
    }
  }
}
