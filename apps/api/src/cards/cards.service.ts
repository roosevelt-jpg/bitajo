import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { createCardProgramAdapter } from "@bitajo/partners";
import type { LaunchCountry } from "@bitajo/shared";
import { PrismaService } from "../prisma/prisma.service";
import { LedgerService } from "../ledger/ledger.service";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import { AuditService } from "../common/audit/audit.service";
import {
  buildCardTopUpLegs,
  resourceDedupeStatus,
} from "../domain/money-rails";
import { PinService } from "../auth/pin.service";
import { readOpsConfig } from "../ops/ops-config-store";

export const CARD_PRODUCTS = {
  cobalt: {
    product: "cobalt",
    form: "VIRTUAL",
    color: "cobalt",
    minTier: "L1" as const,
    dailyLimitMinor: 500_00n,
    monthlyLimitMinor: 5_000_00n,
    atmEnabled: false,
    feeMinor: 0n,
    label: "Cobalt virtual",
  },
  metal: {
    product: "metal",
    form: "VIRTUAL",
    color: "metal",
    minTier: "L2" as const,
    dailyLimitMinor: 2_000_00n,
    monthlyLimitMinor: 20_000_00n,
    atmEnabled: true,
    feeMinor: 0n,
    label: "Metal virtual",
  },
  physical: {
    product: "physical",
    form: "PHYSICAL",
    color: "ink",
    minTier: "L2" as const,
    dailyLimitMinor: 5_000_00n,
    monthlyLimitMinor: 50_000_00n,
    atmEnabled: true,
    feeMinor: 15_00n,
    label: "Physical multi-currency",
  },
} as const;

export type CardProductId = keyof typeof CARD_PRODUCTS;

function tierRank(tier: string) {
  if (tier === "L2") return 2;
  if (tier === "L1") return 1;
  return 0;
}

@Injectable()
export class CardsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly flags: FeatureFlagsService,
    private readonly audit: AuditService,
    private readonly pin: PinService,
  ) {}

  products(userId: string) {
    return this.requireUser(userId).then((user) => ({
      kycTier: user.kycTier,
      items: Object.values(CARD_PRODUCTS).map((p) => ({
        product: p.product,
        form: p.form,
        color: p.color,
        label: p.label,
        minTier: p.minTier,
        dailyLimitMinor: p.dailyLimitMinor.toString(),
        monthlyLimitMinor: p.monthlyLimitMinor.toString(),
        feeMinor: (
          p.form === "PHYSICAL"
            ? p.feeMinor
            : BigInt(readOpsConfig().rates.fees.cardCreationUsdMinor)
        ).toString(),
        eligible:
          Boolean(user.staffRole) || tierRank(user.kycTier) >= tierRank(p.minTier),
      })),
    }));
  }

  async issue(input: {
    userId: string;
    displayName?: string;
    product?: string;
    shippingAddress?: {
      name: string;
      line1: string;
      city: string;
      country: string;
      postalCode?: string;
    };
  }) {
    const user = await this.requireUser(input.userId);
    const country = user.countryCode as LaunchCountry;
    await this.flags.assertEnabled("cards.issue", country);

    const productId = (input.product ?? "cobalt") as CardProductId;
    const product = CARD_PRODUCTS[productId];
    if (!product) throw new BadRequestException("Unknown card product");

    if (!user.staffRole && tierRank(user.kycTier) < tierRank(product.minTier)) {
      throw new BadRequestException(
        `${product.label} requires KYC ${product.minTier}+`,
      );
    }
    if (product.form === "PHYSICAL") {
      const ship = input.shippingAddress;
      if (!ship?.name || !ship.line1 || !ship.city || !ship.country) {
        throw new BadRequestException("Shipping address required for a physical card");
      }
    }

    await this.ensureUsdLiability(input.userId, user.email);

    const existing = await this.prisma.virtualCard.findFirst({
      where: {
        userId: input.userId,
        product: product.product,
        status: { in: ["ACTIVE", "FROZEN"] },
      },
    });
    if (existing) return { card: this.serialize(existing), duplicate: true };

    const issueFeeMinor =
      product.form === "PHYSICAL"
        ? product.feeMinor
        : BigInt(Math.max(0, Math.round(readOpsConfig().rates.fees.cardCreationUsdMinor)));
    if (issueFeeMinor > 0n) {
      const wallet = await this.prisma.wallet.findUnique({
        where: { userId_assetCode: { userId: input.userId, assetCode: "USD" } },
      });
      if (!wallet || wallet.availableMinor < issueFeeMinor) {
        throw new BadRequestException("Insufficient USD balance for the card fee");
      }
      await this.ledger.ensureSystemAccounts();
      const userAccount = await this.ledger.requireUserLiability(input.userId, "USD");
      const fees = await this.ledger.requireSystemAccount("house:fees:USD");
      await this.ledger.postJournal({
        idempotencyKey: `card-fee:${input.userId}:${product.product}:${Date.now()}`,
        memo: `Card fee`,
        referenceType: "card_fee",
        actorId: input.userId,
        lines: [
          {
            ledgerAccountId: userAccount.id,
            amountMinor: issueFeeMinor,
            assetCode: "USD",
          },
          {
            ledgerAccountId: fees.id,
            amountMinor: -issueFeeMinor,
            assetCode: "USD",
          },
        ],
        walletDeltas: [
          { userId: input.userId, assetCode: "USD", deltaAvailable: -issueFeeMinor },
        ],
      });
    }

    const adapter = createCardProgramAdapter(
      process.env.CARD_ADAPTER_MODE,
    );
    const issued = await adapter.issueCard({
      userId: input.userId,
      countryCode: country,
      currency: "USD",
      displayName: input.displayName ?? `Sawa ${product.label}`,
      dailyLimitMinor: product.dailyLimitMinor,
      monthlyLimitMinor: product.monthlyLimitMinor,
    });

    const card = await this.prisma.virtualCard.create({
      data: {
        userId: input.userId,
        countryCode: country,
        provider: issued.provider,
        providerCardId: issued.providerCardId,
        last4: issued.last4,
        panToken: issued.panToken,
        expMonth: issued.expMonth,
        expYear: issued.expYear,
        status: issued.status === "frozen" ? "FROZEN" : "ACTIVE",
        currency: "USD",
        dailyLimitMinor: product.dailyLimitMinor,
        monthlyLimitMinor: product.monthlyLimitMinor,
        mccBlocks: ["7995"],
        onlineEnabled: true,
        atmEnabled: product.atmEnabled,
        pinSet: false,
        product: product.product,
        form: product.form,
        color: product.color,
        shippingStatus: product.form === "PHYSICAL" ? "PENDING" : null,
        shippingAddress: input.shippingAddress ?? undefined,
      },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "cards.issue",
      entityType: "virtual_card",
      entityId: card.id,
      metadata: {
        last4: card.last4,
        providerCardId: card.providerCardId,
        product: product.product,
        form: product.form,
      },
    });

    return { card: this.serialize(card), duplicate: false };
  }

  async list(userId: string) {
    await this.requireUser(userId);
    const cards = await this.prisma.virtualCard.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    return { items: cards.map((c) => this.serialize(c)) };
  }

  async freeze(input: { userId: string; cardId: string; freeze: boolean }) {
    const card = await this.requireOwnedCard(input.userId, input.cardId);
    const adapter = createCardProgramAdapter(
      process.env.CARD_ADAPTER_MODE,
    );
    const result = await adapter.freezeCard({
      providerCardId: card.providerCardId,
      freeze: input.freeze,
    });
    const updated = await this.prisma.virtualCard.update({
      where: { id: card.id },
      data: { status: result.status === "frozen" ? "FROZEN" : "ACTIVE" },
    });
    await this.audit.record({
      actorId: input.userId,
      action: input.freeze ? "cards.freeze" : "cards.unfreeze",
      entityType: "virtual_card",
      entityId: card.id,
    });
    return { card: this.serialize(updated) };
  }

  async topUp(input: {
    userId: string;
    cardId: string;
    amountMinor: string;
    idempotencyKey: string;
    pin: string;
  }) {
    await this.pin.assertPin(input.userId, input.pin);
    const user = await this.requireUser(input.userId);
    await this.flags.assertEnabled("cards.topup", user.countryCode as LaunchCountry);
    const card = await this.requireOwnedCard(input.userId, input.cardId);
    if (card.status !== "ACTIVE") {
      throw new BadRequestException("Card must be active to top up");
    }

    const amountMinor = BigInt(input.amountMinor);
    if (amountMinor <= 0n) throw new BadRequestException("Invalid amount");

    const existing = await this.prisma.cardTopUp.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    });
    const dedupe = resourceDedupeStatus(existing);
    if (dedupe.duplicate && existing) {
      return {
        topUp: {
          id: existing.id,
          amountMinor: existing.amountMinor.toString(),
          providerRef: existing.providerRef,
        },
        card: this.serialize(card),
        duplicate: true,
      };
    }

    const wallet = await this.prisma.wallet.findUnique({
      where: { userId_assetCode: { userId: input.userId, assetCode: "USD" } },
    });
    const fundingPct = Number(readOpsConfig().rates.fees.cardFundingPct);
    const feeMinor =
      Number.isFinite(fundingPct) && fundingPct > 0
        ? BigInt(Math.round(Number(amountMinor) * (fundingPct / 100)))
        : 0n;
    const debitMinor = amountMinor + feeMinor;
    if (!wallet || wallet.availableMinor < debitMinor) {
      throw new BadRequestException("Insufficient USD balance");
    }

    await this.ledger.ensureSystemAccounts();
    const userAccount = await this.ledger.requireUserLiability(input.userId, "USD");
    const cardClearing = await this.ledger.requireSystemAccount(
      "house:card-clearing:USD",
    );
    const feeAccount = await this.ledger.requireSystemAccount("house:fees:USD");
    const lines = [
      ...buildCardTopUpLegs({
        userLiabilityAccountId: userAccount.id,
        cardClearingAccountId: cardClearing.id,
        amountMinor,
      }),
      ...(feeMinor > 0n
        ? [
            {
              ledgerAccountId: userAccount.id,
              amountMinor: feeMinor,
              assetCode: "USD" as const,
            },
            {
              ledgerAccountId: feeAccount.id,
              amountMinor: -feeMinor,
              assetCode: "USD" as const,
            },
          ]
        : []),
    ];

    const topUpRow = await this.prisma.cardTopUp.create({
      data: {
        cardId: card.id,
        userId: input.userId,
        amountMinor,
        assetCode: "USD",
        provider: "pending",
        providerRef: `pending-${input.idempotencyKey}`,
        idempotencyKey: input.idempotencyKey,
      },
    });

    const journal = await this.ledger.postJournal({
      idempotencyKey: `card-topup:${input.idempotencyKey}`,
      memo: `Card top-up ****${card.last4}`,
      referenceType: "card_topup",
      referenceId: topUpRow.id,
      actorId: input.userId,
      lines,
      walletDeltas: [
        { userId: input.userId, assetCode: "USD", deltaAvailable: -debitMinor },
      ],
    });

    const adapter = createCardProgramAdapter(
      process.env.CARD_ADAPTER_MODE,
    );
    const result = await adapter.topUp({
      providerCardId: card.providerCardId,
      amountMinor,
      idempotencyKey: input.idempotencyKey,
    });

    const updatedTopUp = await this.prisma.cardTopUp.update({
      where: { id: topUpRow.id },
      data: {
        provider: result.provider,
        providerRef: result.providerRef,
        journalEntryId: journal.id,
      },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "cards.topup",
      entityType: "card_topup",
      entityId: updatedTopUp.id,
      metadata: { amountMinor: amountMinor.toString(), last4: card.last4 },
    });

    return {
      topUp: {
        id: updatedTopUp.id,
        amountMinor: updatedTopUp.amountMinor.toString(),
        providerRef: updatedTopUp.providerRef,
        cardBalanceMinor: result.balanceMinor.toString(),
      },
      card: this.serialize(card),
      duplicate: false,
    };
  }

  async setControls(input: {
    userId: string;
    cardId: string;
    dailyLimitMinor?: string;
    monthlyLimitMinor?: string;
    onlineEnabled?: boolean;
    atmEnabled?: boolean;
    mccBlocks?: string[];
  }) {
    const card = await this.requireOwnedCard(input.userId, input.cardId);
    const adapter = createCardProgramAdapter(
      process.env.CARD_ADAPTER_MODE,
    );
    const controls = await adapter.setSpendControls({
      providerCardId: card.providerCardId,
      dailyLimitMinor: input.dailyLimitMinor
        ? BigInt(input.dailyLimitMinor)
        : undefined,
      monthlyLimitMinor: input.monthlyLimitMinor
        ? BigInt(input.monthlyLimitMinor)
        : undefined,
      onlineEnabled: input.onlineEnabled,
      atmEnabled: input.atmEnabled,
      mccBlocks: input.mccBlocks,
    });

    const updated = await this.prisma.virtualCard.update({
      where: { id: card.id },
      data: {
        dailyLimitMinor: controls.dailyLimitMinor,
        monthlyLimitMinor: controls.monthlyLimitMinor,
        onlineEnabled: controls.onlineEnabled,
        atmEnabled: controls.atmEnabled,
        mccBlocks: controls.mccBlocks,
      },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "cards.controls",
      entityType: "virtual_card",
      entityId: card.id,
      metadata: {
        dailyLimitMinor: controls.dailyLimitMinor.toString(),
        monthlyLimitMinor: controls.monthlyLimitMinor.toString(),
      },
    });

    return { card: this.serialize(updated) };
  }

  async setPin(input: { userId: string; cardId: string; pinBlock: string }) {
    const card = await this.requireOwnedCard(input.userId, input.cardId);
    if (!/^\d{4,6}$/.test(input.pinBlock)) {
      throw new BadRequestException("PIN must be 4 to 6 digits");
    }
    const adapter = createCardProgramAdapter(
      process.env.CARD_ADAPTER_MODE,
    );
    let result;
    try {
      result = await adapter.setPin({
        providerCardId: card.providerCardId,
        pinBlock: input.pinBlock,
      });
    } catch (err) {
      throw new BadRequestException(
        err instanceof Error
          ? err.message
          : "Card PIN enroll is not available on this issuer program",
      );
    }
    if (!result.pinSet) {
      throw new BadRequestException(
        "Issuer did not confirm PIN enrollment. Lithic virtual cards may not support PIN; use the Sawa transaction PIN.",
      );
    }
    const updated = await this.prisma.virtualCard.update({
      where: { id: card.id },
      data: { pinSet: result.pinSet },
    });
    await this.audit.record({
      actorId: input.userId,
      action: "cards.pin.set",
      entityType: "virtual_card",
      entityId: card.id,
      metadata: { pinSet: result.pinSet },
    });
    return { card: this.serialize(updated) };
  }

  async createThreeDs(input: {
    userId: string;
    cardId: string;
    amountMinor: string;
    merchantName: string;
  }) {
    const card = await this.requireOwnedCard(input.userId, input.cardId);
    const amountMinor = BigInt(input.amountMinor);
    if (amountMinor <= 0n) throw new BadRequestException("Invalid amount");

    const adapter = createCardProgramAdapter(
      process.env.CARD_ADAPTER_MODE,
    );
    const challenge = await adapter.createThreeDsChallenge({
      providerCardId: card.providerCardId,
      amountMinor,
      merchantName: input.merchantName,
      currency: "USD",
    });

    const row = await this.prisma.cardThreeDsChallenge.create({
      data: {
        cardId: card.id,
        challengeId: challenge.challengeId,
        amountMinor,
        merchantName: input.merchantName,
        status: "PENDING",
        acsUrl: challenge.acsUrl,
      },
    });

    return {
      challengeId: row.challengeId,
      status: row.status,
      acsUrl: row.acsUrl,
      amountMinor: row.amountMinor.toString(),
      merchantName: row.merchantName,
    };
  }

  async resolveThreeDs(input: {
    userId: string;
    challengeId: string;
    approve: boolean;
  }) {
    const row = await this.prisma.cardThreeDsChallenge.findUnique({
      where: { challengeId: input.challengeId },
      include: { card: true },
    });
    if (!row || row.card.userId !== input.userId) {
      throw new NotFoundException("Challenge not found");
    }

    const adapter = createCardProgramAdapter(
      process.env.CARD_ADAPTER_MODE,
    );
    const result = await adapter.resolveThreeDsChallenge({
      challengeId: input.challengeId,
      approve: input.approve,
    });

    const updated = await this.prisma.cardThreeDsChallenge.update({
      where: { id: row.id },
      data: {
        status: result.status === "approved" ? "APPROVED" : "DENIED",
        resolvedAt: new Date(),
      },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "cards.3ds.resolve",
      entityType: "card_3ds",
      entityId: updated.id,
      metadata: { status: updated.status, approve: input.approve },
    });

    return {
      challengeId: updated.challengeId,
      status: updated.status,
    };
  }

  private serialize(c: {
    id: string;
    last4: string;
    expMonth: number;
    expYear: number;
    status: string;
    currency: string;
    dailyLimitMinor: bigint;
    monthlyLimitMinor: bigint;
    mccBlocks: string[];
    onlineEnabled: boolean;
    atmEnabled: boolean;
    pinSet: boolean;
    product: string;
    form: string;
    color: string;
    shippingStatus: string | null;
    shippingAddress: unknown;
    panToken: string;
    providerCardId: string;
    createdAt: Date;
  }) {
    return {
      id: c.id,
      last4: c.last4,
      expMonth: c.expMonth,
      expYear: c.expYear,
      status: c.status,
      currency: c.currency,
      dailyLimitMinor: c.dailyLimitMinor.toString(),
      monthlyLimitMinor: c.monthlyLimitMinor.toString(),
      mccBlocks: c.mccBlocks,
      onlineEnabled: c.onlineEnabled,
      atmEnabled: c.atmEnabled,
      pinSet: c.pinSet,
      product: c.product,
      form: c.form,
      color: c.color,
      shippingStatus: c.shippingStatus,
      shippingAddress: c.shippingAddress,
      /** Tokenized — never full PAN */
      panToken: c.panToken,
      providerCardId: c.providerCardId,
      createdAt: c.createdAt,
    };
  }

  private async requireOwnedCard(userId: string, cardId: string) {
    const card = await this.prisma.virtualCard.findFirst({
      where: { id: cardId, userId },
    });
    if (!card) throw new NotFoundException("Card not found");
    return card;
  }

  private async ensureUsdLiability(userId: string, email: string) {
    const existing = await this.prisma.ledgerAccount.findFirst({
      where: { userId, assetCode: "USD", accountType: "USER_LIABILITY" },
    });
    if (existing) return existing;
    await this.prisma.wallet.upsert({
      where: { userId_assetCode: { userId, assetCode: "USD" } },
      create: { userId, assetCode: "USD" },
      update: {},
    });
    return this.prisma.ledgerAccount.create({
      data: {
        userId,
        code: `user:${email.toLowerCase()}:USD`,
        name: "User USD liability",
        assetCode: "USD",
        accountType: "USER_LIABILITY",
      },
    });
  }

  private async requireUser(userId: string) {
    const { ensureStaffPrivileges } = await import("../common/staff-bootstrap");
    await ensureStaffPrivileges(this.prisma, userId);
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    return user;
  }
}
