import { Injectable, UnauthorizedException } from "@nestjs/common";
import { createHmac, timingSafeEqual } from "node:crypto";
import {
  createFiatAdapter,
  createCustodianAdapter,
  createUsdRailAdapter,
  createExpansionCorridorAdapter,
  mapPaystackWebhookPayload,
  resolvePaystackWebhookSecret,
  mapFireblocksWebhookPayload,
  mapUsdWebhookPayload,
} from "@bitajo/partners";
import { isExpansionCountry, type ExpansionCountry } from "@bitajo/shared";
import { Prisma, type CountryCode } from "@bitajo/db";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../common/audit/audit.service";
import { PaymentsService } from "../payments/payments.service";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import { KycService } from "../kyc/kyc.service";
import { UsdService } from "../usd/usd.service";
import { webhookDedupeStatus } from "../domain/money-rails";
import type { LaunchCountry } from "@bitajo/shared";

@Injectable()
export class WebhooksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly payments: PaymentsService,
    private readonly flags: FeatureFlagsService,
    private readonly kyc: KycService,
    private readonly usd: UsdService,
  ) {}

  async ingestFiat(input: {
    countryCode: CountryCode;
    providerEventId: string;
    rawBody: string;
    signatureHeader: string;
    payload: Record<string, unknown>;
  }) {
    const country = input.countryCode;
    if (country === "NG" || country === "GH") {
      await this.flags.assertEnabled(
        country === "NG" ? "deposits.ngn" : "deposits.ghs",
        country,
      );
    } else {
      const depositFlag =
        country === "KE"
          ? "deposits.kes"
          : country === "ZA"
            ? "deposits.zar"
            : country === "UG"
              ? "deposits.ugx"
              : "deposits.rwf";
      await this.flags.assertEnabled(depositFlag);
    }

    const expansion = isExpansionCountry(country);
    const fallbackSecret =
      input.countryCode === "NG"
        ? process.env.WEBHOOK_SECRET_NGN ?? ""
        : input.countryCode === "GH"
          ? process.env.WEBHOOK_SECRET_GHS ?? ""
          : process.env.WEBHOOK_SECRET_EXPANSION ??
            process.env.WEBHOOK_SECRET_NGN ??
            "";
    let provider = "expansion-fiat";
    let valid = false;
    let mapped: ReturnType<typeof mapPaystackWebhookPayload> | null = null;
    if (country === "NG" || country === "GH") {
      const adapter = createFiatAdapter(country, process.env.FIAT_ADAPTER_MODE);
      provider = adapter.provider;
      const isPaystack = adapter.provider.startsWith("paystack");
      const secret = isPaystack
        ? resolvePaystackWebhookSecret(fallbackSecret)
        : fallbackSecret;
      valid = adapter.verifyWebhookSignature({
        rawBody: input.rawBody,
        signatureHeader: input.signatureHeader,
        secret,
      });
      mapped = isPaystack ? mapPaystackWebhookPayload(input.payload) : null;
    } else if (expansion) {
      const adapter = createExpansionCorridorAdapter(
        country as ExpansionCountry,
        process.env.EXPANSION_ADAPTER_MODE,
      );
      provider = adapter.provider;
      valid = verifyHmacHex(input.rawBody, input.signatureHeader, fallbackSecret);
      mapped = mapPaystackWebhookPayload(input.payload);
    }
    const providerEventId =
      mapped?.providerEventId || input.providerEventId;

    if (!valid && process.env.NODE_ENV === "production") {
      throw new UnauthorizedException("Invalid webhook signature");
    }

    const existing = await this.prisma.webhookEvent.findUnique({
      where: {
        provider_providerEventId: {
          provider,
          providerEventId,
        },
      },
    });
    const dedupe = webhookDedupeStatus(existing);
    if (dedupe.duplicate) {
      return { status: "DUPLICATE" as const, id: dedupe.existingId! };
    }

    const event = await this.prisma.webhookEvent.create({
      data: {
        provider,
        providerEventId,
        countryCode: input.countryCode,
        payload: input.payload as Prisma.InputJsonValue,
        signatureValid: valid,
        status: "RECEIVED",
      },
    });

    try {
      let userId =
        mapped?.userId ||
        String(input.payload.user_id ?? input.payload.userId ?? "");
      let amountMinor =
        mapped?.amountMinor ??
        BigInt(String(input.payload.amount_minor ?? input.payload.amountMinor ?? "0"));

      // Resolve user from dedicated VA account number when Paystack omits metadata.
      if (!userId && mapped?.accountNumber) {
        const va = await this.prisma.virtualAccount.findFirst({
          where: {
            accountNumber: mapped.accountNumber,
            countryCode: input.countryCode,
            active: true,
          },
        });
        if (va) userId = va.userId;
      }

      const shouldCredit =
        mapped == null
          ? Boolean(userId && amountMinor > 0n)
          : mapped.creditDeposit && Boolean(userId && amountMinor && amountMinor > 0n);

      if (shouldCredit && userId && amountMinor && amountMinor > 0n) {
        await this.payments.creditFiatDeposit({
          userId,
          amountMinor,
          provider,
          providerRef: providerEventId,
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
          providerEventId,
          eventType: mapped?.eventType ?? null,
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
      process.env.CUSTODIAN_ADAPTER_MODE,
    );
    const secret =
      process.env.FIREBLOCKS_WEBHOOK_SECRET?.trim() ||
      process.env.CUSTODIAN_WEBHOOK_SECRET?.trim() ||
      process.env.WEBHOOK_SECRET_CRYPTO ||
      "";
    const valid = custodian.verifyWebhookSignature({
      rawBody: input.rawBody,
      signatureHeader: input.signatureHeader,
      secret,
    });

    const mapped = custodian.provider.includes("fireblocks")
      ? mapFireblocksWebhookPayload(input.payload)
      : null;
    const providerEventId = mapped?.providerEventId || input.providerEventId;

    if (!valid && process.env.NODE_ENV === "production") {
      throw new UnauthorizedException("Invalid webhook signature");
    }

    const existing = await this.prisma.webhookEvent.findUnique({
      where: {
        provider_providerEventId: {
          provider: custodian.provider,
          providerEventId,
        },
      },
    });
    const dedupe = webhookDedupeStatus(existing);
    if (dedupe.duplicate) {
      return { status: "DUPLICATE" as const, id: dedupe.existingId! };
    }

    const event = await this.prisma.webhookEvent.create({
      data: {
        provider: custodian.provider,
        providerEventId,
        payload: input.payload as Prisma.InputJsonValue,
        signatureValid: valid,
        status: "RECEIVED",
      },
    });

    try {
      const userId =
        mapped?.userId ||
        String(input.payload.user_id ?? input.payload.userId ?? "");
      const assetCode = (mapped?.assetCode ||
        String(
          input.payload.asset_code ?? input.payload.assetCode ?? "USDT",
        )) as "BTC" | "ETH" | "USDT" | "USDC";
      const amountMinor =
        mapped?.amountMinor ??
        BigInt(
          String(input.payload.amount_minor ?? input.payload.amountMinor ?? "0"),
        );

      const shouldCredit =
        mapped == null
          ? Boolean(userId && amountMinor > 0n)
          : mapped.creditDeposit && Boolean(userId && amountMinor && amountMinor > 0n);

      if (
        shouldCredit &&
        userId &&
        amountMinor > 0n &&
        ["BTC", "ETH", "USDT", "USDC"].includes(assetCode)
      ) {
        await this.payments.creditCryptoDeposit({
          userId,
          assetCode,
          amountMinor,
          provider: custodian.provider,
          providerRef: providerEventId,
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
        metadata: {
          providerEventId,
          eventType: mapped?.eventType ?? null,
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

  async ingestUsd(input: {
    providerEventId: string;
    rawBody: string;
    signatureHeader: string;
    payload: Record<string, unknown>;
  }) {
    await this.flags.assertEnabled("deposits.usd");
    const adapter = createUsdRailAdapter(process.env.USD_ADAPTER_MODE);
    const secret =
      process.env.USD_RAIL_WEBHOOK_SECRET?.trim() ||
      process.env.INCREASE_WEBHOOK_SECRET?.trim() ||
      process.env.WEBHOOK_SECRET_USD ||
      "";
    const valid = adapter.verifyWebhookSignature({
      rawBody: input.rawBody,
      signatureHeader: input.signatureHeader,
      secret,
    });
    const mapped = mapUsdWebhookPayload(input.payload);
    const providerEventId = mapped.providerEventId || input.providerEventId;

    if (!valid && process.env.NODE_ENV === "production") {
      throw new UnauthorizedException("Invalid USD webhook signature");
    }

    const existing = await this.prisma.webhookEvent.findUnique({
      where: {
        provider_providerEventId: {
          provider: adapter.provider,
          providerEventId,
        },
      },
    });
    const dedupe = webhookDedupeStatus(existing);
    if (dedupe.duplicate) {
      return { status: "DUPLICATE" as const, id: dedupe.existingId! };
    }

    const event = await this.prisma.webhookEvent.create({
      data: {
        provider: adapter.provider,
        providerEventId,
        payload: input.payload as Prisma.InputJsonValue,
        signatureValid: valid,
        status: "RECEIVED",
      },
    });

    try {
      let userId = mapped.userId ?? "";
      if (!userId && mapped.accountNumber) {
        const acct = await this.prisma.usdReceiveAccount.findFirst({
          where: { accountNumber: mapped.accountNumber, active: true },
        });
        if (acct) userId = acct.userId;
      }
      const amountMinor = mapped.amountMinor ?? 0n;
      if (mapped.creditDeposit && userId && amountMinor > 0n) {
        await this.usd.creditInbound({
          userId,
          amountMinor: amountMinor.toString(),
          providerRef: providerEventId,
          source: "webhook",
          rawPayload: input.payload,
        });
      }

      await this.prisma.webhookEvent.update({
        where: { id: event.id },
        data: { status: "PROCESSED", processedAt: new Date() },
      });
      await this.audit.record({
        action: "webhook.usd.processed",
        entityType: "webhook_event",
        entityId: event.id,
        metadata: { providerEventId, eventType: mapped.eventType },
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

  async ingestKyc(input: {
    providerEventId: string;
    rawBody: string;
    signatureHeader: string;
    payload: Record<string, unknown>;
  }) {
    return this.kyc.applyVendorWebhook(input);
  }
}

function verifyHmacHex(rawBody: string, signatureHeader: string, secret: string): boolean {
  if (!secret) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const provided = signatureHeader.replace(/^sha256=/i, "").trim();
  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
  } catch {
    return false;
  }
}
