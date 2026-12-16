import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { AssetCode } from "@bitajo/shared";
import { PrismaService } from "../prisma/prisma.service";
import { LedgerService } from "../ledger/ledger.service";
import { AuditService } from "../common/audit/audit.service";
import { PinService } from "../auth/pin.service";
import { assertKycAtLeast } from "../common/kyc-gate";
import {
  buildSavingsLockLegs,
  buildSavingsUnlockLegs,
} from "../domain/money-rails";

const P2P_ASSETS = new Set([
  "NGN",
  "GHS",
  "USD",
  "USDT",
  "USDC",
  "BTC",
  "ETH",
  "KES",
  "ZAR",
  "UGX",
  "RWF",
]);

/** Default escrow fee: 0.50% of want amount, paid by taker. */
const DEFAULT_FEE_BPS = 50;

@Injectable()
export class P2pService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly audit: AuditService,
    private readonly pin: PinService,
  ) {}

  async listOpen(userId?: string) {
    const items = await this.prisma.p2pOffer.findMany({
      where: { status: "OPEN" },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return {
      feeBpsDefault: DEFAULT_FEE_BPS,
      items: items.map((o) => this.serialize(o, userId)),
    };
  }

  async listMine(userId: string) {
    await this.requireUser(userId);
    const items = await this.prisma.p2pOffer.findMany({
      where: { OR: [{ makerId: userId }, { takerId: userId }] },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return { items: items.map((o) => this.serialize(o, userId)) };
  }

  async createOffer(input: {
    userId: string;
    sellAsset: string;
    sellAmountMinor: string;
    wantAsset: string;
    wantAmountMinor: string;
    note?: string;
    pin: string;
    idempotencyKey: string;
  }) {
    await this.pin.assertPin(input.userId, input.pin);
    const maker = await this.requireUser(input.userId);
    assertKycAtLeast(maker.kycTier, "L1", "P2P escrow", maker.staffRole);

    this.assertAsset(input.sellAsset);
    this.assertAsset(input.wantAsset);
    if (input.sellAsset === input.wantAsset) {
      throw new BadRequestException("Sell and want assets must differ");
    }
    const sellAmountMinor = BigInt(input.sellAmountMinor);
    const wantAmountMinor = BigInt(input.wantAmountMinor);
    if (sellAmountMinor <= 0n || wantAmountMinor <= 0n) {
      throw new BadRequestException("Invalid amounts");
    }

    const existing = await this.prisma.p2pOffer.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    });
    if (existing) return { offer: this.serialize(existing, input.userId), duplicate: true };

    const wallet = await this.prisma.wallet.findUnique({
      where: {
        userId_assetCode: {
          userId: input.userId,
          assetCode: input.sellAsset as AssetCode,
        },
      },
    });
    if (!wallet || wallet.availableMinor < sellAmountMinor) {
      throw new BadRequestException("Insufficient balance to escrow");
    }

    await this.ledger.ensureSystemAccounts();
    const liability = await this.ledger.requireUserLiability(
      input.userId,
      input.sellAsset as AssetCode,
    );
    const escrow = await this.ensureEscrowAccount(
      input.userId,
      maker.email,
      input.sellAsset as AssetCode,
    );

    const lock = await this.ledger.postJournal({
      idempotencyKey: `p2p-lock-${input.idempotencyKey}`,
      memo: `P2P escrow lock ${input.sellAsset}`,
      referenceType: "p2p_offer",
      actorId: input.userId,
      lines: buildSavingsLockLegs({
        userLiabilityAccountId: liability.id,
        savingsHoldAccountId: escrow.id,
        amountMinor: sellAmountMinor,
        assetCode: input.sellAsset as AssetCode,
      }),
      walletDeltas: [
        {
          userId: input.userId,
          assetCode: input.sellAsset as AssetCode,
          deltaAvailable: -sellAmountMinor,
          deltaHeld: sellAmountMinor,
        },
      ],
    });

    const feeMinor = (wantAmountMinor * BigInt(DEFAULT_FEE_BPS)) / 10000n;
    const offer = await this.prisma.p2pOffer.create({
      data: {
        makerId: input.userId,
        sellAsset: input.sellAsset as AssetCode,
        sellAmountMinor,
        wantAsset: input.wantAsset as AssetCode,
        wantAmountMinor,
        feeBps: DEFAULT_FEE_BPS,
        feeMinor,
        status: "OPEN",
        note: input.note,
        lockJournalId: lock.id,
        idempotencyKey: input.idempotencyKey,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "p2p.offer.create",
      entityType: "p2p_offer",
      entityId: offer.id,
      metadata: {
        sellAsset: input.sellAsset,
        wantAsset: input.wantAsset,
        feeBps: DEFAULT_FEE_BPS,
      },
    });

    return { offer: this.serialize(offer, input.userId), duplicate: false };
  }

  async cancelOffer(input: { userId: string; offerId: string; pin: string }) {
    await this.pin.assertPin(input.userId, input.pin);
    const offer = await this.prisma.p2pOffer.findFirst({
      where: { id: input.offerId, makerId: input.userId, status: "OPEN" },
    });
    if (!offer) throw new NotFoundException("Open offer not found");

    const maker = await this.requireUser(input.userId);
    await this.ledger.ensureSystemAccounts();
    const liability = await this.ledger.requireUserLiability(
      input.userId,
      offer.sellAsset,
    );
    const escrow = await this.ensureEscrowAccount(
      input.userId,
      maker.email,
      offer.sellAsset,
    );

    await this.ledger.postJournal({
      idempotencyKey: `p2p-cancel-${offer.id}`,
      memo: `P2P escrow unlock ${offer.sellAsset}`,
      referenceType: "p2p_offer",
      referenceId: offer.id,
      actorId: input.userId,
      lines: buildSavingsUnlockLegs({
        userLiabilityAccountId: liability.id,
        savingsHoldAccountId: escrow.id,
        amountMinor: offer.sellAmountMinor,
        assetCode: offer.sellAsset,
      }),
      walletDeltas: [
        {
          userId: input.userId,
          assetCode: offer.sellAsset,
          deltaAvailable: offer.sellAmountMinor,
          deltaHeld: -offer.sellAmountMinor,
        },
      ],
    });

    const updated = await this.prisma.p2pOffer.update({
      where: { id: offer.id },
      data: { status: "CANCELLED" },
    });
    return { offer: this.serialize(updated, input.userId) };
  }

  async takeOffer(input: {
    userId: string;
    offerId: string;
    pin: string;
    idempotencyKey: string;
  }) {
    await this.pin.assertPin(input.userId, input.pin);
    const taker = await this.requireUser(input.userId);
    assertKycAtLeast(taker.kycTier, "L1", "P2P escrow", taker.staffRole);

    const offer = await this.prisma.p2pOffer.findFirst({
      where: { id: input.offerId, status: "OPEN" },
    });
    if (!offer) throw new NotFoundException("Offer not available");
    if (offer.makerId === input.userId) {
      throw new BadRequestException("Cannot take your own offer");
    }
    if (offer.expiresAt && offer.expiresAt.getTime() < Date.now()) {
      await this.prisma.p2pOffer.update({
        where: { id: offer.id },
        data: { status: "EXPIRED" },
      });
      throw new BadRequestException("Offer expired");
    }

    const totalDebit = offer.wantAmountMinor + offer.feeMinor;
    const takerWallet = await this.prisma.wallet.findUnique({
      where: {
        userId_assetCode: {
          userId: input.userId,
          assetCode: offer.wantAsset,
        },
      },
    });
    if (!takerWallet || takerWallet.availableMinor < totalDebit) {
      throw new BadRequestException(
        `Insufficient ${offer.wantAsset} (need amount + ${offer.feeBps / 100}% escrow fee)`,
      );
    }

    const maker = await this.requireUser(offer.makerId);
    await this.ledger.ensureSystemAccounts();

    // Ensure wallets + liability books before settlement
    await this.ensureWallet(offer.makerId, offer.wantAsset);
    await this.ensureWallet(input.userId, offer.sellAsset);
    await this.ensureWallet(input.userId, offer.wantAsset);

    const makerSellLiab = await this.ledger.requireUserLiability(
      offer.makerId,
      offer.sellAsset,
    );
    const makerEscrow = await this.ensureEscrowAccount(
      offer.makerId,
      maker.email,
      offer.sellAsset,
    );
    const makerWantLiab = await this.ledger.requireUserLiability(
      offer.makerId,
      offer.wantAsset,
    );
    const takerWantLiab = await this.ledger.requireUserLiability(
      input.userId,
      offer.wantAsset,
    );
    const takerSellLiab = await this.ledger.requireUserLiability(
      input.userId,
      offer.sellAsset,
    );
    const feeAcct = await this.requireFeeAccount(offer.wantAsset);

    // Settle in two journals for balance-per-asset: unlock+pay sell, then want+fee
    const unlockLines = buildSavingsUnlockLegs({
      userLiabilityAccountId: makerSellLiab.id,
      savingsHoldAccountId: makerEscrow.id,
      amountMinor: offer.sellAmountMinor,
      assetCode: offer.sellAsset,
    });
    // After unlock, sell sits on maker liability; transfer to taker
    const sellTransfer = [
      {
        ledgerAccountId: makerSellLiab.id,
        amountMinor: offer.sellAmountMinor,
        assetCode: offer.sellAsset,
      },
      {
        ledgerAccountId: takerSellLiab.id,
        amountMinor: -offer.sellAmountMinor,
        assetCode: offer.sellAsset,
      },
    ];

    await this.ledger.postJournal({
      idempotencyKey: `p2p-sell-${input.idempotencyKey}`,
      memo: `P2P release ${offer.sellAsset} to taker`,
      referenceType: "p2p_offer",
      referenceId: offer.id,
      actorId: input.userId,
      lines: [...unlockLines, ...sellTransfer],
      walletDeltas: [
        {
          userId: offer.makerId,
          assetCode: offer.sellAsset,
          deltaHeld: -offer.sellAmountMinor,
          // unlock would add available then transfer removes it → net 0 available
          deltaAvailable: 0n,
        },
        {
          userId: input.userId,
          assetCode: offer.sellAsset,
          deltaAvailable: offer.sellAmountMinor,
        },
      ],
    });

    const wantLines = [
      {
        ledgerAccountId: takerWantLiab.id,
        amountMinor: totalDebit,
        assetCode: offer.wantAsset,
      },
      {
        ledgerAccountId: makerWantLiab.id,
        amountMinor: -offer.wantAmountMinor,
        assetCode: offer.wantAsset,
      },
    ];
    if (offer.feeMinor > 0n) {
      wantLines.push({
        ledgerAccountId: feeAcct.id,
        amountMinor: -offer.feeMinor,
        assetCode: offer.wantAsset,
      });
    }

    const settle = await this.ledger.postJournal({
      idempotencyKey: `p2p-want-${input.idempotencyKey}`,
      memo: `P2P pay ${offer.wantAsset} + escrow fee`,
      referenceType: "p2p_offer",
      referenceId: offer.id,
      actorId: input.userId,
      lines: wantLines,
      walletDeltas: [
        {
          userId: input.userId,
          assetCode: offer.wantAsset,
          deltaAvailable: -totalDebit,
        },
        {
          userId: offer.makerId,
          assetCode: offer.wantAsset,
          deltaAvailable: offer.wantAmountMinor,
        },
      ],
    });

    const updated = await this.prisma.p2pOffer.update({
      where: { id: offer.id },
      data: {
        status: "SETTLED",
        takerId: input.userId,
        settleJournalId: settle.id,
      },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "p2p.offer.take",
      entityType: "p2p_offer",
      entityId: offer.id,
      metadata: {
        makerId: offer.makerId,
        feeMinor: offer.feeMinor.toString(),
      },
    });

    return { offer: this.serialize(updated, input.userId) };
  }

  private async ensureWallet(userId: string, assetCode: AssetCode) {
    await this.prisma.wallet.upsert({
      where: { userId_assetCode: { userId, assetCode } },
      create: {
        userId,
        assetCode,
        availableMinor: 0n,
        heldMinor: 0n,
      },
      update: {},
    });
    const user = await this.requireUser(userId);
    const code = `user:${user.email.toLowerCase()}:${assetCode}`;
    const existing = await this.prisma.ledgerAccount.findUnique({ where: { code } });
    if (!existing) {
      await this.prisma.ledgerAccount.create({
        data: {
          userId,
          code,
          name: `User ${assetCode} liability`,
          assetCode,
          accountType: "USER_LIABILITY",
        },
      });
    }
  }

  private async ensureEscrowAccount(
    userId: string,
    email: string,
    assetCode: AssetCode,
  ) {
    const code = `user:${userId}:escrow:${assetCode}`;
    const existing = await this.prisma.ledgerAccount.findUnique({ where: { code } });
    if (existing) return existing;
    return this.prisma.ledgerAccount.create({
      data: {
        userId,
        code,
        name: `User ${assetCode} P2P escrow (${email})`,
        assetCode,
        accountType: "USER_LIABILITY",
      },
    });
  }

  private async requireFeeAccount(assetCode: AssetCode) {
    // Prefer dedicated fee account; fall back to USD fees for exotic assets
    const preferred = `house:fees:${assetCode}`;
    try {
      return await this.ledger.requireSystemAccount(preferred);
    } catch {
      if (assetCode === "USDT" || assetCode === "USDC" || assetCode === "BTC" || assetCode === "ETH") {
        // Create crypto fee books on demand via upsert path in ensure
        await this.prisma.ledgerAccount.upsert({
          where: { code: preferred },
          create: {
            code: preferred,
            name: `${assetCode} fees revenue`,
            assetCode,
            accountType: "FEES_REVENUE",
          },
          update: {},
        });
        return this.ledger.requireSystemAccount(preferred);
      }
      throw new BadRequestException(`No fee account for ${assetCode}`);
    }
  }

  private assertAsset(assetCode: string) {
    if (!P2P_ASSETS.has(assetCode)) {
      throw new BadRequestException("Unsupported P2P asset");
    }
  }

  private async requireUser(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    return user;
  }

  private serialize(
    o: {
      id: string;
      makerId: string;
      takerId: string | null;
      sellAsset: string;
      sellAmountMinor: bigint;
      wantAsset: string;
      wantAmountMinor: bigint;
      feeBps: number;
      feeMinor: bigint;
      status: string;
      note: string | null;
      expiresAt: Date | null;
      createdAt: Date;
    },
    viewerId?: string,
  ) {
    return {
      id: o.id,
      makerId: o.makerId,
      takerId: o.takerId,
      sellAsset: o.sellAsset,
      sellAmountMinor: o.sellAmountMinor.toString(),
      wantAsset: o.wantAsset,
      wantAmountMinor: o.wantAmountMinor.toString(),
      feeBps: o.feeBps,
      feeMinor: o.feeMinor.toString(),
      status: o.status,
      note: o.note,
      expiresAt: o.expiresAt,
      createdAt: o.createdAt,
      mine: viewerId ? o.makerId === viewerId : false,
      role: viewerId
        ? o.makerId === viewerId
          ? "maker"
          : o.takerId === viewerId
            ? "taker"
            : null
        : null,
    };
  }
}
