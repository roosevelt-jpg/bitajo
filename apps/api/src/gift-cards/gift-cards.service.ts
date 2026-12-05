import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { createGiftCardProcessor } from "@bitajo/partners";
import { HOME_FIAT, type LaunchCountry } from "@bitajo/shared";
import { PrismaService } from "../prisma/prisma.service";
import { LedgerService } from "../ledger/ledger.service";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import { AuditService } from "../common/audit/audit.service";
import {
  buildGiftCardSettlementLegs,
  resourceDedupeStatus,
} from "../domain/money-rails";

@Injectable()
export class GiftCardsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly flags: FeatureFlagsService,
    private readonly audit: AuditService,
  ) {}

  async submitSell(input: {
    userId: string;
    brand: string;
    faceValueMinor: string;
    codeOrImageRef: string;
    idempotencyKey: string;
  }) {
    const user = await this.requireUser(input.userId);
    const country = user.countryCode as LaunchCountry;
    await this.flags.assertEnabled("giftcards.sell", country);

    const faceValueMinor = BigInt(input.faceValueMinor);
    if (faceValueMinor <= 0n) throw new BadRequestException("Invalid face value");

    const existing = await this.prisma.giftCardOrder.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    });
    const dedupe = resourceDedupeStatus(existing);
    if (dedupe.duplicate && existing) {
      return { order: this.serialize(existing), duplicate: true };
    }

    const processor = createGiftCardProcessor(
      process.env.GIFTCARD_ADAPTER_MODE,
    );
    const result = await processor.submitSell({
      userId: input.userId,
      brand: input.brand,
      faceValueMinor,
      currency: "USD",
      countryCode: country,
      codeOrImageRef: input.codeOrImageRef,
      idempotencyKey: input.idempotencyKey,
    });

    const settlementAsset = result.settlementAsset;
    let status: "SUBMITTED" | "FRAUD_REVIEW" | "APPROVED" | "REJECTED" | "SETTLED" =
      "SUBMITTED";
    if (result.fraudDecision === "reject") status = "REJECTED";
    else if (result.fraudDecision === "manual_review") status = "FRAUD_REVIEW";
    else status = "APPROVED";

    const order = await this.prisma.giftCardOrder.create({
      data: {
        userId: input.userId,
        countryCode: country,
        brand: input.brand,
        faceValueMinor,
        faceCurrency: "USD",
        settlementAsset,
        settlementMinor: result.settlementMinor,
        status,
        fraudDecision: result.fraudDecision,
        riskScore: result.riskScore,
        provider: result.provider,
        providerRef: result.providerRef,
        codeOrImageRef: input.codeOrImageRef,
        idempotencyKey: input.idempotencyKey,
      },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "giftcard.sell.submitted",
      entityType: "gift_card_order",
      entityId: order.id,
      metadata: {
        brand: input.brand,
        fraudDecision: result.fraudDecision,
        riskScore: result.riskScore,
        status,
      },
    });

    if (result.fraudDecision === "auto_approve") {
      return this.settleOrder(order.id);
    }

    return { order: this.serialize(order), duplicate: false };
  }

  /** Ops/fraud queue — approve a manual-review order and settle */
  async approveFromFraudQueue(orderId: string, actorId?: string) {
    const order = await this.prisma.giftCardOrder.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException("Order not found");
    if (order.status !== "FRAUD_REVIEW") {
      throw new BadRequestException(`Cannot approve order in status ${order.status}`);
    }
    await this.prisma.giftCardOrder.update({
      where: { id: orderId },
      data: { status: "APPROVED", fraudDecision: "auto_approve" },
    });
    await this.audit.record({
      actorId,
      action: "giftcard.fraud.approved",
      entityType: "gift_card_order",
      entityId: orderId,
    });
    return this.settleOrder(orderId);
  }

  async rejectFromFraudQueue(orderId: string, actorId?: string) {
    const order = await this.prisma.giftCardOrder.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException("Order not found");
    if (order.status !== "FRAUD_REVIEW" && order.status !== "SUBMITTED") {
      throw new BadRequestException(`Cannot reject order in status ${order.status}`);
    }
    const updated = await this.prisma.giftCardOrder.update({
      where: { id: orderId },
      data: { status: "REJECTED", fraudDecision: "reject" },
    });
    await this.audit.record({
      actorId,
      action: "giftcard.fraud.rejected",
      entityType: "gift_card_order",
      entityId: orderId,
    });
    return { order: this.serialize(updated) };
  }

  async listFraudQueue() {
    const orders = await this.prisma.giftCardOrder.findMany({
      where: { status: "FRAUD_REVIEW" },
      orderBy: { createdAt: "asc" },
      take: 100,
    });
    return { items: orders.map((o) => this.serialize(o)) };
  }

  async listOrders(userId: string) {
    await this.requireUser(userId);
    const orders = await this.prisma.giftCardOrder.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return { items: orders.map((o) => this.serialize(o)) };
  }

  async listCatalog(userId: string, query?: { countryCode?: string; productName?: string }) {
    const user = await this.requireUser(userId);
    await this.flags.assertEnabled("giftcards.buy", user.countryCode as LaunchCountry);
    const processor = createGiftCardProcessor(process.env.GIFTCARD_ADAPTER_MODE);
    const items = await processor.listCatalog({
      countryCode: query?.countryCode,
      productName: query?.productName,
    });
    return {
      provider: processor.provider,
      items: items.map((p) => ({
        productId: p.productId,
        brand: p.brand,
        productName: p.productName,
        countryCode: p.countryCode,
        currencyCode: p.currencyCode,
        denominationType: p.denominationType,
        minAmount: p.minAmount ?? null,
        maxAmount: p.maxAmount ?? null,
        fixedDenominations: p.fixedDenominations ?? [],
        discountPercentage: p.discountPercentage ?? null,
      })),
    };
  }

  async buy(input: {
    userId: string;
    productId?: string;
    brand?: string;
    faceValueMinor?: string;
    unitPrice?: string;
    quantity?: number;
    recipientEmail?: string;
    idempotencyKey: string;
  }) {
    const user = await this.requireUser(input.userId);
    await this.flags.assertEnabled("giftcards.buy", user.countryCode as LaunchCountry);
    const processor = createGiftCardProcessor(process.env.GIFTCARD_ADAPTER_MODE);

    if (input.productId) {
      const unitPrice = Number(input.unitPrice ?? 0);
      if (!(unitPrice > 0)) {
        throw new BadRequestException("unitPrice required for catalog purchase");
      }
      return processor.purchase({
        userId: input.userId,
        productId: input.productId,
        quantity: input.quantity ?? 1,
        unitPrice,
        countryCode: user.countryCode as LaunchCountry,
        recipientEmail: input.recipientEmail,
        idempotencyKey: input.idempotencyKey,
      });
    }

    if (!input.brand || !input.faceValueMinor) {
      throw new BadRequestException("Provide productId+unitPrice or brand+faceValueMinor");
    }
    return processor.buyStub({
      userId: input.userId,
      brand: input.brand,
      faceValueMinor: BigInt(input.faceValueMinor),
      countryCode: user.countryCode as LaunchCountry,
      idempotencyKey: input.idempotencyKey,
    });
  }

  /** @deprecated prefer buy() */
  async buyStub(input: {
    userId: string;
    brand: string;
    faceValueMinor: string;
    idempotencyKey: string;
  }) {
    return this.buy(input);
  }

  private async settleOrder(orderId: string) {
    const order = await this.prisma.giftCardOrder.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException("Order not found");
    if (order.status === "SETTLED") {
      return { order: this.serialize(order), duplicate: true };
    }
    if (order.status !== "APPROVED") {
      throw new BadRequestException(`Cannot settle order in status ${order.status}`);
    }

    const assetCode = order.settlementAsset as "NGN" | "GHS";
    if (assetCode !== "NGN" && assetCode !== "GHS") {
      throw new BadRequestException("Invalid settlement asset");
    }
    if (order.settlementMinor <= 0n) {
      throw new BadRequestException("Nothing to settle");
    }

    await this.ledger.ensureSystemAccounts();
    const userAccount = await this.ledger.requireUserLiability(order.userId, assetCode);
    const clearing = await this.ledger.requireSystemAccount(`house:clearing:${assetCode}`);
    const lines = buildGiftCardSettlementLegs({
      clearingAccountId: clearing.id,
      userLiabilityAccountId: userAccount.id,
      amountMinor: order.settlementMinor,
      assetCode,
    });

    const journal = await this.ledger.postJournal({
      idempotencyKey: `giftcard-settle:${order.idempotencyKey}`,
      memo: `Gift card sell ${order.brand} → ${assetCode}`,
      referenceType: "gift_card_order",
      referenceId: order.id,
      actorId: order.userId,
      lines,
      walletDeltas: [
        {
          userId: order.userId,
          assetCode,
          deltaAvailable: order.settlementMinor,
        },
      ],
    });

    const settled = await this.prisma.giftCardOrder.update({
      where: { id: order.id },
      data: { status: "SETTLED", journalEntryId: journal.id },
    });

    await this.audit.record({
      actorId: order.userId,
      action: "giftcard.sell.settled",
      entityType: "gift_card_order",
      entityId: settled.id,
      metadata: {
        settlementMinor: order.settlementMinor.toString(),
        settlementAsset: assetCode,
        homeFiat: HOME_FIAT[order.countryCode as LaunchCountry],
      },
    });

    return { order: this.serialize(settled), duplicate: false };
  }

  private serialize(o: {
    id: string;
    brand: string;
    faceValueMinor: bigint;
    settlementAsset: string;
    settlementMinor: bigint;
    status: string;
    fraudDecision: string | null;
    riskScore: number | null;
    countryCode: string;
    idempotencyKey: string;
    createdAt: Date;
  }) {
    return {
      id: o.id,
      brand: o.brand,
      faceValueMinor: o.faceValueMinor.toString(),
      settlementAsset: o.settlementAsset,
      settlementMinor: o.settlementMinor.toString(),
      status: o.status,
      fraudDecision: o.fraudDecision,
      riskScore: o.riskScore,
      countryCode: o.countryCode,
      idempotencyKey: o.idempotencyKey,
      createdAt: o.createdAt,
    };
  }

  private async requireUser(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    return user;
  }
}
