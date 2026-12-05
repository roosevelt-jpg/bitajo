import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { AssetCode, LaunchCountry } from "@bitajo/shared";
import { PrismaService } from "../prisma/prisma.service";
import { LedgerService } from "../ledger/ledger.service";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import { AuditService } from "../common/audit/audit.service";
import { buildCheckoutLegs, resourceDedupeStatus } from "../domain/money-rails";

const CHECKOUT_TTL_MS = 30 * 60 * 1000;

@Injectable()
export class CheckoutService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly flags: FeatureFlagsService,
    private readonly audit: AuditService,
  ) {}

  async createSession(input: {
    merchantUserId: string;
    organizationId?: string;
    assetCode: string;
    amountMinor: string;
    description?: string;
    successUrl?: string;
    cancelUrl?: string;
    idempotencyKey: string;
  }) {
    const merchant = await this.requireUser(input.merchantUserId);
    await this.flags.assertEnabled(
      "checkout.merchant",
      merchant.countryCode as LaunchCountry,
    );

    const existing = await this.prisma.checkoutSession.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    });
    const dedupe = resourceDedupeStatus(existing);
    if (dedupe.duplicate && existing) {
      return { session: this.serialize(existing), duplicate: true };
    }

    const amountMinor = BigInt(input.amountMinor);
    if (amountMinor <= 0n) throw new BadRequestException("Invalid amount");
    const assetCode = input.assetCode as AssetCode;
    if (!["NGN", "GHS", "USD", "USDT", "USDC"].includes(assetCode)) {
      throw new BadRequestException("Unsupported checkout asset");
    }

    if (input.organizationId) {
      const org = await this.prisma.organization.findUnique({
        where: { id: input.organizationId },
      });
      if (!org) throw new NotFoundException("Organization not found");
    }

    const session = await this.prisma.checkoutSession.create({
      data: {
        organizationId: input.organizationId,
        merchantUserId: input.merchantUserId,
        assetCode,
        amountMinor,
        description: input.description,
        successUrl: input.successUrl,
        cancelUrl: input.cancelUrl,
        idempotencyKey: input.idempotencyKey,
        expiresAt: new Date(Date.now() + CHECKOUT_TTL_MS),
        status: "OPEN",
      },
    });

    await this.audit.record({
      actorId: input.merchantUserId,
      action: "checkout.create",
      entityType: "checkout_session",
      entityId: session.id,
      metadata: { amountMinor: amountMinor.toString(), assetCode },
    });

    return {
      session: this.serialize(session),
      widgetUrl: `/checkout/${session.id}`,
      duplicate: false,
    };
  }

  async getSession(sessionId: string) {
    const session = await this.prisma.checkoutSession.findUnique({
      where: { id: sessionId },
    });
    if (!session) throw new NotFoundException("Checkout session not found");
    if (session.status === "OPEN" && session.expiresAt.getTime() <= Date.now()) {
      const expired = await this.prisma.checkoutSession.update({
        where: { id: session.id },
        data: { status: "EXPIRED" },
      });
      return { session: this.serialize(expired) };
    }
    return { session: this.serialize(session) };
  }

  async pay(input: { sessionId: string; payerUserId: string }) {
    const payer = await this.requireUser(input.payerUserId);
    await this.flags.assertEnabled(
      "checkout.merchant",
      payer.countryCode as LaunchCountry,
    );

    const session = await this.prisma.checkoutSession.findUnique({
      where: { id: input.sessionId },
    });
    if (!session) throw new NotFoundException("Checkout session not found");
    if (session.status !== "OPEN") {
      throw new BadRequestException(`Session is ${session.status}`);
    }
    if (session.expiresAt.getTime() <= Date.now()) {
      await this.prisma.checkoutSession.update({
        where: { id: session.id },
        data: { status: "EXPIRED" },
      });
      throw new BadRequestException("Checkout session expired");
    }
    if (!session.merchantUserId) {
      throw new BadRequestException("Merchant user required for wallet checkout");
    }
    if (session.merchantUserId === input.payerUserId) {
      throw new BadRequestException("Cannot pay your own checkout");
    }

    const assetCode = session.assetCode as AssetCode;
    const wallet = await this.prisma.wallet.findUnique({
      where: {
        userId_assetCode: { userId: input.payerUserId, assetCode },
      },
    });
    if (!wallet || wallet.availableMinor < session.amountMinor) {
      throw new BadRequestException("Insufficient balance");
    }

    await this.ensureUserLiability(session.merchantUserId, assetCode);
    const payerLiability = await this.ledger.requireUserLiability(
      input.payerUserId,
      assetCode,
    );
    const merchantLiability = await this.ledger.requireUserLiability(
      session.merchantUserId,
      assetCode,
    );
    const lines = buildCheckoutLegs({
      payerLiabilityAccountId: payerLiability.id,
      merchantLiabilityAccountId: merchantLiability.id,
      amountMinor: session.amountMinor,
      assetCode,
    });

    const journal = await this.ledger.postJournal({
      idempotencyKey: `checkout-pay:${session.idempotencyKey}`,
      memo: session.description ?? "Checkout payment",
      referenceType: "checkout_session",
      referenceId: session.id,
      actorId: input.payerUserId,
      lines,
      walletDeltas: [
        {
          userId: input.payerUserId,
          assetCode,
          deltaAvailable: -session.amountMinor,
        },
        {
          userId: session.merchantUserId,
          assetCode,
          deltaAvailable: session.amountMinor,
        },
      ],
    });

    const paid = await this.prisma.checkoutSession.update({
      where: { id: session.id },
      data: {
        status: "PAID",
        payerUserId: input.payerUserId,
        journalEntryId: journal.id,
        paidAt: new Date(),
      },
    });

    await this.audit.record({
      actorId: input.payerUserId,
      action: "checkout.paid",
      entityType: "checkout_session",
      entityId: paid.id,
      metadata: {
        amountMinor: session.amountMinor.toString(),
        assetCode,
        merchantUserId: session.merchantUserId,
      },
    });

    return { session: this.serialize(paid) };
  }

  private async ensureUserLiability(userId: string, assetCode: AssetCode) {
    const existing = await this.prisma.ledgerAccount.findFirst({
      where: { userId, assetCode, accountType: "USER_LIABILITY" },
    });
    if (existing) return existing;
    const user = await this.requireUser(userId);
    await this.prisma.wallet.upsert({
      where: { userId_assetCode: { userId, assetCode } },
      create: { userId, assetCode },
      update: {},
    });
    return this.prisma.ledgerAccount.create({
      data: {
        userId,
        code: `user:${user.email.toLowerCase()}:${assetCode}`,
        name: `User ${assetCode} liability`,
        assetCode,
        accountType: "USER_LIABILITY",
      },
    });
  }

  private serialize(s: {
    id: string;
    organizationId: string | null;
    merchantUserId: string | null;
    payerUserId: string | null;
    assetCode: string;
    amountMinor: bigint;
    status: string;
    description: string | null;
    successUrl: string | null;
    cancelUrl: string | null;
    expiresAt: Date;
    paidAt: Date | null;
    createdAt: Date;
  }) {
    return {
      id: s.id,
      organizationId: s.organizationId,
      merchantUserId: s.merchantUserId,
      payerUserId: s.payerUserId,
      assetCode: s.assetCode,
      amountMinor: s.amountMinor.toString(),
      status: s.status,
      description: s.description,
      successUrl: s.successUrl,
      cancelUrl: s.cancelUrl,
      expiresAt: s.expiresAt,
      paidAt: s.paidAt,
      createdAt: s.createdAt,
    };
  }

  private async requireUser(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    return user;
  }
}
