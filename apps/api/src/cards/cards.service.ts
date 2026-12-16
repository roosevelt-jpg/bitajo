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

const DEFAULT_DAILY_LIMIT = 500_00n; // $500
const DEFAULT_MONTHLY_LIMIT = 5_000_00n; // $5,000

@Injectable()
export class CardsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly flags: FeatureFlagsService,
    private readonly audit: AuditService,
    private readonly pin: PinService,
  ) {}

  async issue(input: { userId: string; displayName?: string }) {
    const user = await this.requireUser(input.userId);
    const country = user.countryCode as LaunchCountry;
    await this.flags.assertEnabled("cards.issue", country);

    if (user.kycTier === "L0" && !user.staffRole) {
      throw new BadRequestException("KYC L1+ required to issue a virtual card");
    }

    await this.ensureUsdLiability(input.userId, user.email);

    const existing = await this.prisma.virtualCard.findFirst({
      where: { userId: input.userId, status: { in: ["ACTIVE", "FROZEN"] } },
    });
    if (existing) return { card: this.serialize(existing), duplicate: true };

    const adapter = createCardProgramAdapter(
      process.env.CARD_ADAPTER_MODE,
    );
    const issued = await adapter.issueCard({
      userId: input.userId,
      countryCode: country,
      currency: "USD",
      displayName: input.displayName ?? "Sawa USD",
      dailyLimitMinor: DEFAULT_DAILY_LIMIT,
      monthlyLimitMinor: DEFAULT_MONTHLY_LIMIT,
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
        dailyLimitMinor: DEFAULT_DAILY_LIMIT,
        monthlyLimitMinor: DEFAULT_MONTHLY_LIMIT,
        mccBlocks: ["7995"],
        onlineEnabled: true,
        atmEnabled: false,
        pinSet: false,
      },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "cards.issue",
      entityType: "virtual_card",
      entityId: card.id,
      metadata: { last4: card.last4, providerCardId: card.providerCardId },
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
    if (!wallet || wallet.availableMinor < amountMinor) {
      throw new BadRequestException("Insufficient USD balance");
    }

    await this.ledger.ensureSystemAccounts();
    const userAccount = await this.ledger.requireUserLiability(input.userId, "USD");
    const cardClearing = await this.ledger.requireSystemAccount(
      "house:card-clearing:USD",
    );
    const lines = buildCardTopUpLegs({
      userLiabilityAccountId: userAccount.id,
      cardClearingAccountId: cardClearing.id,
      amountMinor,
    });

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
        { userId: input.userId, assetCode: "USD", deltaAvailable: -amountMinor },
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
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    return user;
  }
}
