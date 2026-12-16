import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  SAVINGS_INTERVALS,
  type AssetCode,
  type SavingsInterval,
} from "@bitajo/shared";
import { PrismaService } from "../prisma/prisma.service";
import { TransfersService } from "../transfers/transfers.service";
import { AuditService } from "../common/audit/audit.service";
import { nextSavingsRunAt } from "../domain/money-rails";

const MONEY_ASSETS = new Set([
  "NGN",
  "GHS",
  "USD",
  "USDT",
  "USDC",
  "BTC",
  "KES",
  "ZAR",
  "UGX",
  "RWF",
]);

@Injectable()
export class LifestyleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly transfers: TransfersService,
    private readonly audit: AuditService,
  ) {}

  async createMoneyRequest(input: {
    userId: string;
    toHandle?: string;
    assetCode: string;
    amountMinor: string;
    note?: string;
    splitHandles?: string[];
  }) {
    await this.requireUser(input.userId);
    this.assertAsset(input.assetCode);
    const amountMinor = BigInt(input.amountMinor);
    if (amountMinor <= 0n) throw new BadRequestException("Invalid amount");

    const handles = (input.splitHandles?.length
      ? input.splitHandles
      : input.toHandle
        ? [input.toHandle]
        : []
    ).map((h) => h.trim()).filter(Boolean);

    if (!handles.length) {
      throw new BadRequestException("Recipient required");
    }

    const splitGroupId = handles.length > 1 ? `split_${Date.now()}_${Math.random().toString(36).slice(2, 8)}` : null;
    const perAmount =
      handles.length > 1
        ? amountMinor / BigInt(handles.length)
        : amountMinor;
    if (perAmount <= 0n) throw new BadRequestException("Split amount too small");

    const created = [];
    for (const handle of handles) {
      let toUserId: string | null = null;
      try {
        const found = await this.transfers.lookup(handle);
        toUserId = found.userId;
        if (toUserId === input.userId) {
          throw new BadRequestException("Cannot request from yourself");
        }
      } catch (err) {
        if (err instanceof BadRequestException) throw err;
        // Keep open request even if handle not yet on Sawa
      }
      const row = await this.prisma.moneyRequest.create({
        data: {
          fromUserId: input.userId,
          toUserId,
          toHandle: handle.replace(/^@/, "").toLowerCase(),
          assetCode: input.assetCode as AssetCode,
          amountMinor: perAmount,
          note: input.note,
          splitGroupId,
          status: "OPEN",
          expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        },
      });
      created.push(this.serializeRequest(row));
    }

    await this.audit.record({
      actorId: input.userId,
      action: "money_request.create",
      entityType: "money_request",
      entityId: created[0]?.id ?? input.userId,
      metadata: { count: created.length, splitGroupId, assetCode: input.assetCode },
    });

    return { items: created, splitGroupId };
  }

  async listMoneyRequests(userId: string) {
    await this.requireUser(userId);
    const items = await this.prisma.moneyRequest.findMany({
      where: {
        OR: [{ fromUserId: userId }, { toUserId: userId }],
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return {
      items: items.map((r) => ({
        ...this.serializeRequest(r),
        direction: r.fromUserId === userId ? "out" : "in",
      })),
    };
  }

  async cancelMoneyRequest(userId: string, requestId: string) {
    const row = await this.prisma.moneyRequest.findFirst({
      where: { id: requestId, fromUserId: userId, status: "OPEN" },
    });
    if (!row) throw new NotFoundException("Request not found");
    const updated = await this.prisma.moneyRequest.update({
      where: { id: requestId },
      data: { status: "CANCELLED" },
    });
    return { request: this.serializeRequest(updated) };
  }

  async payMoneyRequest(input: {
    userId: string;
    requestId: string;
    pin: string;
    idempotencyKey: string;
  }) {
    const row = await this.prisma.moneyRequest.findFirst({
      where: {
        id: input.requestId,
        status: "OPEN",
        OR: [{ toUserId: input.userId }, { toUserId: null }],
      },
    });
    if (!row) throw new NotFoundException("Request not found");
    if (row.fromUserId === input.userId) {
      throw new BadRequestException("Cannot pay your own request");
    }
    if (row.toUserId && row.toUserId !== input.userId) {
      throw new BadRequestException("This request is for someone else");
    }

    const sent = await this.transfers.send({
      userId: input.userId,
      toUserId: row.fromUserId,
      assetCode: row.assetCode,
      amountMinor: row.amountMinor.toString(),
      memo: row.note ?? "Money request",
      pin: input.pin,
      idempotencyKey: input.idempotencyKey,
    });

    const updated = await this.prisma.moneyRequest.update({
      where: { id: row.id },
      data: {
        status: "PAID",
        paidTransferId: sent.transfer.id,
        toUserId: input.userId,
      },
    });

    return { request: this.serializeRequest(updated), transfer: sent.transfer };
  }

  async createRecurring(input: {
    userId: string;
    toHandle: string;
    assetCode: string;
    amountMinor: string;
    interval: string;
    memo?: string;
  }) {
    await this.requireUser(input.userId);
    this.assertAsset(input.assetCode);
    if (!(SAVINGS_INTERVALS as readonly string[]).includes(input.interval)) {
      throw new BadRequestException("Invalid interval");
    }
    const amountMinor = BigInt(input.amountMinor);
    if (amountMinor <= 0n) throw new BadRequestException("Invalid amount");

    const found = await this.transfers.lookup(input.toHandle);
    if (found.userId === input.userId) {
      throw new BadRequestException("Cannot schedule to yourself");
    }

    const row = await this.prisma.recurringTransfer.create({
      data: {
        fromUserId: input.userId,
        toUserId: found.userId,
        assetCode: input.assetCode as AssetCode,
        amountMinor,
        interval: input.interval as SavingsInterval,
        status: "ACTIVE",
        nextRunAt: nextSavingsRunAt(input.interval as SavingsInterval),
        memo: input.memo,
      },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "recurring.create",
      entityType: "recurring_transfer",
      entityId: row.id,
      metadata: { toUserId: found.userId, assetCode: input.assetCode },
    });

    return { item: this.serializeRecurring(row) };
  }

  async listRecurring(userId: string) {
    await this.requireUser(userId);
    const items = await this.prisma.recurringTransfer.findMany({
      where: { fromUserId: userId },
      orderBy: { createdAt: "desc" },
    });
    return { items: items.map((r) => this.serializeRecurring(r)) };
  }

  async setRecurringStatus(userId: string, id: string, status: "ACTIVE" | "PAUSED" | "CANCELLED") {
    const row = await this.prisma.recurringTransfer.findFirst({
      where: { id, fromUserId: userId },
    });
    if (!row) throw new NotFoundException("Recurring transfer not found");
    const updated = await this.prisma.recurringTransfer.update({
      where: { id },
      data: { status },
    });
    return { item: this.serializeRecurring(updated) };
  }

  async runRecurring(input: {
    userId: string;
    id: string;
    pin: string;
    idempotencyKey: string;
  }) {
    const row = await this.prisma.recurringTransfer.findFirst({
      where: { id: input.id, fromUserId: input.userId, status: "ACTIVE" },
    });
    if (!row) throw new NotFoundException("Recurring transfer not found");

    const sent = await this.transfers.send({
      userId: input.userId,
      toUserId: row.toUserId,
      assetCode: row.assetCode,
      amountMinor: row.amountMinor.toString(),
      memo: row.memo ?? "Recurring transfer",
      pin: input.pin,
      idempotencyKey: input.idempotencyKey,
    });

    const updated = await this.prisma.recurringTransfer.update({
      where: { id: row.id },
      data: { nextRunAt: nextSavingsRunAt(row.interval as SavingsInterval) },
    });

    return { item: this.serializeRecurring(updated), transfer: sent.transfer };
  }

  async createSubscription(input: {
    userId: string;
    merchantName: string;
    category?: string;
    assetCode: string;
    amountMinor: string;
    interval: string;
    autoPay?: boolean;
    note?: string;
  }) {
    await this.requireUser(input.userId);
    this.assertAsset(input.assetCode);
    if (!(SAVINGS_INTERVALS as readonly string[]).includes(input.interval)) {
      throw new BadRequestException("Invalid interval");
    }
    const amountMinor = BigInt(input.amountMinor);
    if (amountMinor <= 0n) throw new BadRequestException("Invalid amount");
    if (!input.merchantName.trim()) {
      throw new BadRequestException("Merchant name required");
    }

    const row = await this.prisma.subscription.create({
      data: {
        userId: input.userId,
        merchantName: input.merchantName.trim(),
        category: input.category?.trim() || null,
        assetCode: input.assetCode as AssetCode,
        amountMinor,
        interval: input.interval as SavingsInterval,
        status: "ACTIVE",
        nextChargeAt: nextSavingsRunAt(input.interval as SavingsInterval),
        autoPay: Boolean(input.autoPay),
        note: input.note,
      },
    });

    return { item: this.serializeSubscription(row) };
  }

  async listSubscriptions(userId: string) {
    await this.requireUser(userId);
    const items = await this.prisma.subscription.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    return { items: items.map((s) => this.serializeSubscription(s)) };
  }

  async setSubscriptionStatus(
    userId: string,
    id: string,
    status: "ACTIVE" | "PAUSED" | "CANCELLED",
  ) {
    const row = await this.prisma.subscription.findFirst({
      where: { id, userId },
    });
    if (!row) throw new NotFoundException("Subscription not found");
    const updated = await this.prisma.subscription.update({
      where: { id },
      data: { status },
    });
    return { item: this.serializeSubscription(updated) };
  }

  private assertAsset(assetCode: string) {
    if (!MONEY_ASSETS.has(assetCode)) {
      throw new BadRequestException("Unsupported asset");
    }
  }

  private async requireUser(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    return user;
  }

  private serializeRequest(r: {
    id: string;
    fromUserId: string;
    toUserId: string | null;
    toHandle: string | null;
    assetCode: string;
    amountMinor: bigint;
    note: string | null;
    splitGroupId: string | null;
    status: string;
    paidTransferId: string | null;
    expiresAt: Date | null;
    createdAt: Date;
  }) {
    return {
      id: r.id,
      fromUserId: r.fromUserId,
      toUserId: r.toUserId,
      toHandle: r.toHandle,
      assetCode: r.assetCode,
      amountMinor: r.amountMinor.toString(),
      note: r.note,
      splitGroupId: r.splitGroupId,
      status: r.status,
      paidTransferId: r.paidTransferId,
      expiresAt: r.expiresAt,
      createdAt: r.createdAt,
    };
  }

  private serializeRecurring(r: {
    id: string;
    fromUserId: string;
    toUserId: string;
    assetCode: string;
    amountMinor: bigint;
    interval: string;
    status: string;
    nextRunAt: Date;
    memo: string | null;
    createdAt: Date;
  }) {
    return {
      id: r.id,
      fromUserId: r.fromUserId,
      toUserId: r.toUserId,
      assetCode: r.assetCode,
      amountMinor: r.amountMinor.toString(),
      interval: r.interval,
      status: r.status,
      nextRunAt: r.nextRunAt,
      memo: r.memo,
      createdAt: r.createdAt,
    };
  }

  private serializeSubscription(s: {
    id: string;
    merchantName: string;
    category: string | null;
    assetCode: string;
    amountMinor: bigint;
    interval: string;
    status: string;
    nextChargeAt: Date | null;
    autoPay: boolean;
    note: string | null;
    createdAt: Date;
  }) {
    return {
      id: s.id,
      merchantName: s.merchantName,
      category: s.category,
      assetCode: s.assetCode,
      amountMinor: s.amountMinor.toString(),
      interval: s.interval,
      status: s.status,
      nextChargeAt: s.nextChargeAt,
      autoPay: s.autoPay,
      note: s.note,
      createdAt: s.createdAt,
    };
  }
}
