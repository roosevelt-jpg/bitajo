import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { AssetCode } from "@bitajo/shared";
import { PrismaService } from "../prisma/prisma.service";
import { LedgerService } from "../ledger/ledger.service";
import { AuditService } from "../common/audit/audit.service";
import { NotifyService } from "../common/notify/notify.service";
import { PinService } from "../auth/pin.service";
import {
  buildInternalTransferLegs,
  resourceDedupeStatus,
} from "../domain/money-rails";
import { assertKycAtLeast } from "../common/kyc-gate";

const TRANSFER_ASSETS = new Set(["NGN", "GHS", "USD", "USDT", "USDC", "BTC"]);

@Injectable()
export class TransfersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly audit: AuditService,
    private readonly notify: NotifyService,
    private readonly pin: PinService,
  ) {}

  async lookup(handle: string) {
    const raw = handle.trim();
    const q = raw.toLowerCase().replace(/^@/, "");
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { handle: q },
          { email: q },
          { phone: raw },
          { id: raw },
        ],
      },
      select: {
        id: true,
        email: true,
        phone: true,
        countryCode: true,
        handle: true,
      },
    });
    if (!user) throw new NotFoundException("Recipient not found");
    return {
      userId: user.id,
      handle: user.handle,
      email: user.email.replace(/(.{2}).+(@.+)/, "$1***$2"),
      phone: user.phone.slice(0, 6) + "****",
      countryCode: user.countryCode,
    };
  }

  async send(input: {
    userId: string;
    toUserId?: string;
    toHandle?: string;
    assetCode: string;
    amountMinor: string;
    memo?: string;
    pin: string;
    idempotencyKey: string;
  }) {
    await this.pin.assertPin(input.userId, input.pin);

    if (!TRANSFER_ASSETS.has(input.assetCode)) {
      throw new BadRequestException("Unsupported asset for transfer");
    }
    const assetCode = input.assetCode as AssetCode;
    const amountMinor = BigInt(input.amountMinor);
    if (amountMinor <= 0n) throw new BadRequestException("Invalid amount");

    let toUserId = input.toUserId;
    if (!toUserId && input.toHandle) {
      const found = await this.lookup(input.toHandle);
      toUserId = found.userId;
    }
    if (!toUserId) throw new BadRequestException("Recipient required");
    if (toUserId === input.userId) {
      throw new BadRequestException("Cannot transfer to yourself");
    }

    const [fromUser, toUser] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: input.userId } }),
      this.prisma.user.findUnique({ where: { id: toUserId } }),
    ]);
    if (!fromUser || !toUser) throw new NotFoundException("User not found");
    assertKycAtLeast(fromUser.kycTier, "L1", "internal transfer");

    const existing = await this.prisma.transfer.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    });
    const dedupe = resourceDedupeStatus(existing);
    if (dedupe.duplicate && existing) {
      return { transfer: this.serialize(existing), duplicate: true };
    }

    const wallet = await this.prisma.wallet.findUnique({
      where: { userId_assetCode: { userId: input.userId, assetCode } },
    });
    if (!wallet || wallet.availableMinor < amountMinor) {
      throw new BadRequestException("Insufficient balance");
    }

    await this.ledger.ensureSystemAccounts();
    const fromAcct = await this.ledger.requireUserLiability(input.userId, assetCode);
    const toAcct = await this.ledger.requireUserLiability(toUserId, assetCode);
    const lines = buildInternalTransferLegs({
      fromLiabilityAccountId: fromAcct.id,
      toLiabilityAccountId: toAcct.id,
      amountMinor,
      assetCode,
    });

    const transfer = await this.prisma.transfer.create({
      data: {
        fromUserId: input.userId,
        toUserId,
        assetCode,
        amountMinor,
        status: "PENDING",
        memo: input.memo,
        idempotencyKey: input.idempotencyKey,
      },
    });

    const journal = await this.ledger.postJournal({
      idempotencyKey: `transfer:${input.idempotencyKey}`,
      memo: input.memo ?? `P2P ${assetCode}`,
      referenceType: "transfer",
      referenceId: transfer.id,
      actorId: input.userId,
      lines,
      walletDeltas: [
        { userId: input.userId, assetCode, deltaAvailable: -amountMinor },
        { userId: toUserId, assetCode, deltaAvailable: amountMinor },
      ],
    });

    const updated = await this.prisma.transfer.update({
      where: { id: transfer.id },
      data: { status: "POSTED", journalEntryId: journal.id },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "transfer.posted",
      entityType: "transfer",
      entityId: updated.id,
      metadata: {
        toUserId,
        assetCode,
        amountMinor: amountMinor.toString(),
      },
    });

    const when = new Date().toLocaleString();
    const amountLabel = `${amountMinor.toString()} ${assetCode}`;
    await Promise.all([
      this.notify.sendActivity({
        to: fromUser.email,
        kind: "transfer",
        subject: "Sawa transfer sent",
        html: this.notify.brandedShell({
          headline: "Transfer sent",
          bodyHtml: `<p>You sent <b>${amountLabel}</b>.</p><p><b>When:</b> ${when}</p>`,
          ctaLabel: "View activity",
          ctaHref: "https://sawamoney.com/home",
        }),
      }),
      this.notify.sendActivity({
        to: toUser.email,
        kind: "transfer",
        subject: "Sawa transfer received",
        html: this.notify.brandedShell({
          headline: "Transfer received",
          bodyHtml: `<p>You received <b>${amountLabel}</b>.</p><p><b>When:</b> ${when}</p>`,
          ctaLabel: "View wallet",
          ctaHref: "https://sawamoney.com/home",
        }),
      }),
    ]);

    return { transfer: this.serialize(updated), duplicate: false };
  }

  async list(userId: string) {
    const items = await this.prisma.transfer.findMany({
      where: { OR: [{ fromUserId: userId }, { toUserId: userId }] },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return { items: items.map((t) => this.serialize(t)) };
  }

  private serialize(t: {
    id: string;
    fromUserId: string;
    toUserId: string;
    assetCode: string;
    amountMinor: bigint;
    status: string;
    memo: string | null;
    idempotencyKey: string;
    createdAt: Date;
  }) {
    return {
      ...t,
      amountMinor: t.amountMinor.toString(),
      createdAt: t.createdAt.toISOString(),
    };
  }
}
