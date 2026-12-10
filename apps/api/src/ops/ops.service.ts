import { Injectable, NotFoundException } from "@nestjs/common";
import {
  FEATURE_FLAGS,
  FEATURE_FLAGS_DEFAULT_OFF,
  isFeatureFlagDefaultOff,
  type FeatureFlagKey,
} from "@bitajo/shared";
import { PrismaService } from "../prisma/prisma.service";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import { CorridorsService } from "../corridors/corridors.service";
import { snapshotMetrics } from "../common/observability/observability";
import { KycService } from "../kyc/kyc.service";
import { isStaffRole, type StaffRoleName } from "./ops-roles";

@Injectable()
export class OpsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly flags: FeatureFlagsService,
    private readonly corridors: CorridorsService,
    private readonly kyc: KycService,
  ) {}

  async dashboard() {
    await this.flags.assertEnabled("ops.console");
    const [users, deposits, giftReview, orgs, corridors] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.deposit.count({ where: { status: "CREDITED" } }),
      this.prisma.giftCardOrder.count({ where: { status: "FRAUD_REVIEW" } }),
      this.prisma.organization.count(),
      this.corridors.list(),
    ]);
    return {
      brand: "Bitajo",
      counts: {
        users,
        creditedDeposits: deposits,
        giftCardFraudQueue: giftReview,
        organizations: orgs,
      },
      corridors,
      metrics: snapshotMetrics(),
    };
  }

  async listFlags() {
    await this.flags.assertEnabled("ops.console");
    const items = [];
    for (const key of FEATURE_FLAGS) {
      const enabled = await this.flags.isEnabled(key);
      items.push({
        key,
        enabled,
        defaultOff: isFeatureFlagDefaultOff(key),
      });
    }
    return {
      items,
      defaultOffKeys: FEATURE_FLAGS_DEFAULT_OFF,
    };
  }

  async setFlag(input: { key: string; enabled: boolean }) {
    await this.flags.assertEnabled("ops.console");
    if (!(FEATURE_FLAGS as readonly string[]).includes(input.key)) {
      throw new NotFoundException(`Unknown flag ${input.key}`);
    }
    const key = input.key as FeatureFlagKey;
    await this.flags.setFlag(key, input.enabled);
    return {
      key,
      enabled: await this.flags.isEnabled(key),
    };
  }

  async giftCardFraudQueue() {
    await this.flags.assertEnabled("ops.console");
    const items = await this.prisma.giftCardOrder.findMany({
      where: { status: "FRAUD_REVIEW" },
      orderBy: { createdAt: "asc" },
      take: 100,
    });
    return {
      items: items.map((o) => ({
        id: o.id,
        brand: o.brand,
        faceValueMinor: o.faceValueMinor.toString(),
        settlementAsset: o.settlementAsset,
        settlementMinor: o.settlementMinor.toString(),
        riskScore: o.riskScore,
        fraudDecision: o.fraudDecision,
        countryCode: o.countryCode,
        createdAt: o.createdAt,
      })),
    };
  }

  async recentAudit(limit = 50) {
    await this.flags.assertEnabled("ops.console");
    const events = await this.prisma.auditEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: Math.min(limit, 100),
    });
    return {
      items: events.map((e) => ({
        id: e.id,
        action: e.action,
        entityType: e.entityType,
        entityId: e.entityId,
        actorId: e.actorId,
        createdAt: e.createdAt,
      })),
    };
  }

  async listScreeningHits(limit = 50) {
    await this.flags.assertEnabled("ops.console");
    return this.kyc.listOpenScreeningHits(limit);
  }

  async clearScreeningHit(input: {
    hitId: string;
    clearedBy: string;
    note?: string;
  }) {
    await this.flags.assertEnabled("ops.console");
    return this.kyc.clearScreeningHit(input);
  }

  async setStaffRole(input: {
    userId: string;
    role: StaffRoleName | null;
  }) {
    await this.flags.assertEnabled("ops.console");
    const user = await this.prisma.user.findUnique({
      where: { id: input.userId },
    });
    if (!user) throw new NotFoundException("User not found");
    if (input.role !== null && !isStaffRole(input.role)) {
      throw new NotFoundException(`Unknown staff role ${input.role}`);
    }
    const updated = await this.prisma.user.update({
      where: { id: input.userId },
      data: { staffRole: input.role },
      select: { id: true, email: true, staffRole: true },
    });
    return { user: updated };
  }

  async listUsers(input?: { q?: string; tier?: string; limit?: number }) {
    await this.flags.assertEnabled("ops.console");
    const limit = Math.min(input?.limit ?? 50, 100);
    const q = input?.q?.trim();
    const users = await this.prisma.user.findMany({
      where: {
        ...(input?.tier ? { kycTier: input.tier as "L0" | "L1" | "L2" } : {}),
        ...(q
          ? {
              OR: [
                { email: { contains: q, mode: "insensitive" } },
                { phone: { contains: q } },
                { id: { contains: q } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        id: true,
        email: true,
        phone: true,
        countryCode: true,
        kycTier: true,
        staffRole: true,
        crossHoldEnabled: true,
        totpEnabled: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return { items: users };
  }

  async getUser(userId: string) {
    await this.flags.assertEnabled("ops.console");
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        phone: true,
        countryCode: true,
        kycTier: true,
        staffRole: true,
        crossHoldEnabled: true,
        totpEnabled: true,
        createdAt: true,
        updatedAt: true,
        wallets: {
          select: {
            assetCode: true,
            availableMinor: true,
            heldMinor: true,
          },
        },
        kycCases: {
          orderBy: { createdAt: "desc" },
          take: 5,
          select: {
            id: true,
            status: true,
            tierTarget: true,
            createdAt: true,
            decidedAt: true,
          },
        },
      },
    });
    if (!user) throw new NotFoundException("User not found");
    return {
      user: {
        ...user,
        wallets: user.wallets.map((w) => ({
          assetCode: w.assetCode,
          availableMinor: w.availableMinor.toString(),
          heldMinor: w.heldMinor.toString(),
        })),
      },
    };
  }

  listKycQueue(input?: { status?: string; limit?: number }) {
    return this.flags.assertEnabled("ops.console").then(() => this.kyc.listQueue(input));
  }

  getKycCase(caseId: string) {
    return this.flags.assertEnabled("ops.console").then(() => this.kyc.getCaseForStaff(caseId));
  }

  reviewKyc(input: {
    caseId: string;
    decision: "APPROVE" | "REJECT";
    note?: string;
    reviewerId: string;
  }) {
    return this.flags
      .assertEnabled("ops.console")
      .then(() => this.kyc.staffReview(input));
  }

  async listTransactions(input?: {
    q?: string;
    product?: string;
    status?: string;
    limit?: number;
  }) {
    await this.flags.assertEnabled("ops.console");
    const limit = Math.min(input?.limit ?? 50, 100);
    const q = input?.q?.trim().toLowerCase();
    const product = input?.product?.toLowerCase();

    const [deposits, payouts, transfers, cryptoOut, gifts, bills] = await Promise.all([
      !product || product === "deposit" || product === "usd"
        ? this.prisma.deposit.findMany({
            orderBy: { createdAt: "desc" },
            take: limit,
            include: { user: { select: { email: true } } },
          })
        : Promise.resolve([]),
      !product || product === "payout" || product === "bank"
        ? this.prisma.payout.findMany({
            orderBy: { createdAt: "desc" },
            take: limit,
            include: { user: { select: { email: true } } },
          })
        : Promise.resolve([]),
      !product || product === "transfer"
        ? this.prisma.transfer.findMany({
            orderBy: { createdAt: "desc" },
            take: limit,
            include: {
              fromUser: { select: { email: true } },
              toUser: { select: { email: true } },
            },
          })
        : Promise.resolve([]),
      !product || product === "crypto"
        ? this.prisma.cryptoWithdrawal.findMany({
            orderBy: { createdAt: "desc" },
            take: limit,
            include: { user: { select: { email: true } } },
          })
        : Promise.resolve([]),
      !product || product === "gift"
        ? this.prisma.giftCardOrder.findMany({
            orderBy: { createdAt: "desc" },
            take: limit,
            include: { user: { select: { email: true } } },
          })
        : Promise.resolve([]),
      !product || product === "bills"
        ? this.prisma.billPayment.findMany({
            orderBy: { createdAt: "desc" },
            take: limit,
            include: { user: { select: { email: true } } },
          })
        : Promise.resolve([]),
    ]);

    type Row = {
      id: string;
      type: string;
      user: string;
      assetCode: string;
      amountMinor: string;
      feeMinor: string;
      status: string;
      createdAt: Date;
    };

    const rows: Row[] = [
      ...deposits.map((d) => ({
        id: d.id,
        type: "deposit",
        user: d.user.email,
        assetCode: d.assetCode,
        amountMinor: d.amountMinor.toString(),
        feeMinor: "0",
        status: d.status,
        createdAt: d.createdAt,
      })),
      ...payouts.map((p) => ({
        id: p.id,
        type: "payout",
        user: p.user.email,
        assetCode: p.assetCode,
        amountMinor: p.amountMinor.toString(),
        feeMinor: p.feeMinor.toString(),
        status: p.status,
        createdAt: p.createdAt,
      })),
      ...transfers.map((t) => ({
        id: t.id,
        type: "transfer",
        user: `${t.fromUser.email} → ${t.toUser.email}`,
        assetCode: t.assetCode,
        amountMinor: t.amountMinor.toString(),
        feeMinor: "0",
        status: t.status,
        createdAt: t.createdAt,
      })),
      ...cryptoOut.map((c) => ({
        id: c.id,
        type: "crypto_out",
        user: c.user.email,
        assetCode: c.assetCode,
        amountMinor: c.amountMinor.toString(),
        feeMinor: "0",
        status: c.status,
        createdAt: c.createdAt,
      })),
      ...gifts.map((g) => ({
        id: g.id,
        type: "gift_card",
        user: g.user.email,
        assetCode: g.settlementAsset,
        amountMinor: g.settlementMinor.toString(),
        feeMinor: "0",
        status: g.status,
        createdAt: g.createdAt,
      })),
      ...bills.map((b) => ({
        id: b.id,
        type: "bill",
        user: b.user.email,
        assetCode: b.assetCode,
        amountMinor: b.amountMinor.toString(),
        feeMinor: "0",
        status: b.status,
        createdAt: b.createdAt,
      })),
    ];

    let filtered = rows;
    if (input?.status) {
      filtered = filtered.filter((r) => r.status === input.status);
    }
    if (q) {
      filtered = filtered.filter(
        (r) =>
          r.id.toLowerCase().includes(q) ||
          r.user.toLowerCase().includes(q) ||
          r.type.includes(q),
      );
    }

    filtered.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return {
      items: filtered.slice(0, limit).map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
      })),
    };
  }

  async listWithdrawals(input?: { limit?: number }) {
    await this.flags.assertEnabled("ops.console");
    const limit = Math.min(input?.limit ?? 50, 100);
    const [payouts, crypto] = await Promise.all([
      this.prisma.payout.findMany({
        where: { status: "PENDING" },
        orderBy: { createdAt: "asc" },
        take: limit,
        include: {
          user: { select: { email: true, phone: true } },
          bankAccount: {
            select: { bankCode: true, accountNumber: true, accountName: true },
          },
        },
      }),
      this.prisma.cryptoWithdrawal.findMany({
        where: { status: "PENDING" },
        orderBy: { createdAt: "asc" },
        take: limit,
        include: { user: { select: { email: true, phone: true } } },
      }),
    ]);

    return {
      items: [
        ...payouts.map((p) => ({
          id: p.id,
          kind: "payout" as const,
          user: p.user.email,
          phone: p.user.phone,
          assetCode: p.assetCode,
          amountMinor: p.amountMinor.toString(),
          destination: p.bankAccount
            ? `${p.bankAccount.bankCode} · ${p.bankAccount.accountNumber}`
            : p.provider,
          reasonHeld: Number(p.amountMinor) >= 500_000_000 ? "Over ₦5m" : "Manual review",
          risk: Number(p.amountMinor) >= 500_000_000 ? "medium" : "low",
          createdAt: p.createdAt.toISOString(),
        })),
        ...crypto.map((c) => ({
          id: c.id,
          kind: "crypto" as const,
          user: c.user.email,
          phone: c.user.phone,
          assetCode: c.assetCode,
          amountMinor: c.amountMinor.toString(),
          destination: `${c.destinationAddress.slice(0, 8)}… (${c.network})`,
          reasonHeld: "Crypto withdraw pending",
          risk: "medium",
          createdAt: c.createdAt.toISOString(),
        })),
      ].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    };
  }

  async reviewWithdrawal(input: {
    id: string;
    kind: "payout" | "crypto";
    decision: "APPROVE" | "REJECT";
    reviewerId: string;
  }) {
    await this.flags.assertEnabled("ops.console");
    if (input.kind === "payout") {
      const row = await this.prisma.payout.findUnique({ where: { id: input.id } });
      if (!row) throw new NotFoundException("Payout not found");
      if (row.status !== "PENDING") {
        throw new NotFoundException(`Payout not pending (${row.status})`);
      }
      const updated = await this.prisma.payout.update({
        where: { id: input.id },
        data: {
          status: input.decision === "APPROVE" ? "SUBMITTED" : "CANCELLED",
        },
      });
      return { kind: "payout", id: updated.id, status: updated.status };
    }

    const row = await this.prisma.cryptoWithdrawal.findUnique({ where: { id: input.id } });
    if (!row) throw new NotFoundException("Crypto withdrawal not found");
    if (row.status !== "PENDING") {
      throw new NotFoundException(`Withdrawal not pending (${row.status})`);
    }
    const updated = await this.prisma.cryptoWithdrawal.update({
      where: { id: input.id },
      data: {
        status: input.decision === "APPROVE" ? "SUBMITTED" : "CANCELLED",
      },
    });
    return { kind: "crypto", id: updated.id, status: updated.status };
  }

  async treasury() {
    await this.flags.assertEnabled("ops.console");
    const wallets = await this.prisma.wallet.groupBy({
      by: ["assetCode"],
      _sum: { availableMinor: true, heldMinor: true },
    });
    const liabilities = wallets.map((w) => {
      const available = w._sum.availableMinor ?? 0n;
      const held = w._sum.heldMinor ?? 0n;
      const total = available + held;
      // Stub hot/cold split until custody integration
      const hot = (total * 15n) / 100n;
      const cold = total - hot;
      const targetHot = (total * 20n) / 100n;
      return {
        assetCode: w.assetCode,
        network: w.assetCode === "BTC" ? "bitcoin" : w.assetCode === "NGN" || w.assetCode === "GHS" ? "fiat" : "omnibus",
        hotMinor: hot.toString(),
        coldMinor: cold.toString(),
        targetHotMinor: targetHot.toString(),
        liabilitiesMinor: total.toString(),
        hotVsTarget:
          targetHot === 0n
            ? "n/a"
            : hot >= targetHot
              ? "above"
              : "below",
      };
    });

    const porNumerator = liabilities.reduce((a, r) => a + BigInt(r.hotMinor) + BigInt(r.coldMinor), 0n);
    const porDenom = liabilities.reduce((a, r) => a + BigInt(r.liabilitiesMinor), 0n);

    return {
      wallets: liabilities,
      proofOfReservesPct:
        porDenom === 0n ? 100 : Number((porNumerator * 10000n) / porDenom) / 100,
      note: "Hot/cold split is a stub until custody wallets are wired.",
    };
  }

  async listTickets(input?: { status?: string; limit?: number }) {
    await this.flags.assertEnabled("ops.console");
    const limit = Math.min(input?.limit ?? 50, 100);
    const allowed = new Set(["OPEN", "PENDING", "RESOLVED", "CLOSED"]);
    const status =
      input?.status && allowed.has(input.status)
        ? (input.status as "OPEN" | "PENDING" | "RESOLVED" | "CLOSED")
        : undefined;
    const tickets = await this.prisma.supportTicket.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: "desc" },
      take: limit,
      include: { user: { select: { email: true, phone: true } } },
    });
    return {
      items: tickets.map((t) => ({
        id: t.id,
        subject: t.subject,
        status: t.status,
        countryCode: t.countryCode,
        email: t.user.email,
        phone: t.user.phone,
        createdAt: t.createdAt.toISOString(),
        ageMinutes: Math.round((Date.now() - t.createdAt.getTime()) / 60_000),
      })),
    };
  }

  async ratesSnapshot() {
    await this.flags.assertEnabled("ops.console");
    const openQuotes = await this.prisma.quote.findMany({
      where: { status: "OPEN" },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        pair: true,
        side: true,
        fromAsset: true,
        toAsset: true,
        fromAmountMinor: true,
        toAmountMinor: true,
        rateScaled: true,
        feeMinor: true,
        expiresAt: true,
        createdAt: true,
      },
    });
    return {
      quotes: openQuotes.map((q) => ({
        ...q,
        fromAmountMinor: q.fromAmountMinor.toString(),
        toAmountMinor: q.toAmountMinor.toString(),
        rateScaled: q.rateScaled.toString(),
        feeMinor: q.feeMinor.toString(),
        expiresAt: q.expiresAt.toISOString(),
        createdAt: q.createdAt.toISOString(),
      })),
      sample: {
        USD_NGN: 1598,
        BTC_USD: 96420,
        USDT_USD: 1,
      },
      note: "Live spreads edit UI later — showing open quotes + sample bases.",
    };
  }

  async listStaff() {
    await this.flags.assertEnabled("ops.console");
    const users = await this.prisma.user.findMany({
      where: { staffRole: { not: null } },
      orderBy: { email: "asc" },
      take: 100,
      select: {
        id: true,
        email: true,
        phone: true,
        staffRole: true,
        updatedAt: true,
      },
    });
    return {
      items: users.map((u) => ({
        ...u,
        updatedAt: u.updatedAt.toISOString(),
      })),
      matrix: [
        { permission: "View users", VIEWER: true, ANALYST: true, ADMIN: true },
        { permission: "Approve KYC", VIEWER: false, ANALYST: true, ADMIN: true },
        { permission: "Approve withdrawals", VIEWER: false, ANALYST: true, ADMIN: true },
        { permission: "Edit rates and fees", VIEWER: false, ANALYST: false, ADMIN: true },
        { permission: "Move treasury funds", VIEWER: false, ANALYST: false, ADMIN: true },
        { permission: "Clear screening", VIEWER: false, ANALYST: true, ADMIN: true },
        { permission: "Manage staff roles", VIEWER: false, ANALYST: false, ADMIN: true },
        { permission: "Toggle feature flags", VIEWER: false, ANALYST: false, ADMIN: true },
      ],
    };
  }
}
