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

@Injectable()
export class OpsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly flags: FeatureFlagsService,
    private readonly corridors: CorridorsService,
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
}
