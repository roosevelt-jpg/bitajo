import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { REFERRAL_REWARD_USD_MINOR, type LaunchCountry } from "@bitajo/shared";
import { PrismaService } from "../prisma/prisma.service";
import { LedgerService } from "../ledger/ledger.service";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import { AuditService } from "../common/audit/audit.service";
import { buildUsdDepositLegs } from "../domain/money-rails";

function makeCode(userId: string): string {
  const suffix = userId.replace(/\W/g, "").slice(-6).toUpperCase();
  return `Sawa-${suffix}`;
}

@Injectable()
export class ReferralsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly flags: FeatureFlagsService,
    private readonly audit: AuditService,
  ) {}

  async ensureCode(userId: string) {
    const user = await this.requireUser(userId);
    await this.flags.assertEnabled("referrals", user.countryCode as LaunchCountry);

    const existing = await this.prisma.referralCode.findUnique({ where: { userId } });
    if (existing) return { code: existing };

    const code = await this.prisma.referralCode.create({
      data: { userId, code: makeCode(userId) },
    });
    await this.audit.record({
      actorId: userId,
      action: "referrals.code.create",
      entityType: "referral_code",
      entityId: code.id,
      metadata: { code: code.code },
    });
    return { code };
  }

  async applyCode(input: { refereeUserId: string; code: string }) {
    const referee = await this.requireUser(input.refereeUserId);
    await this.flags.assertEnabled("referrals", referee.countryCode as LaunchCountry);

    const already = await this.prisma.referralAttribution.findUnique({
      where: { refereeId: input.refereeUserId },
    });
    if (already) {
      return { attribution: already, duplicate: true };
    }

    const referralCode = await this.prisma.referralCode.findFirst({
      where: { code: { equals: input.code.trim(), mode: "insensitive" } },
    });
    if (!referralCode || !referralCode.active) {
      throw new BadRequestException("Invalid referral code");
    }
    if (referralCode.userId === input.refereeUserId) {
      throw new BadRequestException("Cannot use your own referral code");
    }

    const attribution = await this.prisma.referralAttribution.create({
      data: {
        referrerId: referralCode.userId,
        refereeId: input.refereeUserId,
        codeId: referralCode.id,
      },
    });

    await this.prisma.referralReward.create({
      data: {
        userId: referralCode.userId,
        refereeId: input.refereeUserId,
        amountMinor: REFERRAL_REWARD_USD_MINOR,
        assetCode: "USD",
        status: "PENDING",
        idempotencyKey: `ref-reward:${attribution.id}`,
      },
    });

    await this.audit.record({
      actorId: input.refereeUserId,
      action: "referrals.apply",
      entityType: "referral_attribution",
      entityId: attribution.id,
      metadata: { code: referralCode.code, referrerId: referralCode.userId },
    });

    return { attribution, duplicate: false };
  }

  /**
   * Qualify + pay referral after referee's first successful deposit.
   * Called from payments path or manually for demo.
   */
  async qualifyAndPay(input: { refereeUserId: string; idempotencyKey?: string }) {
    const attribution = await this.prisma.referralAttribution.findUnique({
      where: { refereeId: input.refereeUserId },
    });
    if (!attribution) {
      throw new NotFoundException("No referral attribution for this user");
    }

    const reward = await this.prisma.referralReward.findFirst({
      where: {
        userId: attribution.referrerId,
        refereeId: input.refereeUserId,
        status: { in: ["PENDING", "QUALIFIED"] },
      },
    });
    if (!reward) {
      const paid = await this.prisma.referralReward.findFirst({
        where: {
          userId: attribution.referrerId,
          refereeId: input.refereeUserId,
          status: "PAID",
        },
      });
      if (paid) return { reward: this.serializeReward(paid), duplicate: true };
      throw new NotFoundException("No pending referral reward");
    }

    if (reward.status === "PAID") {
      return { reward: this.serializeReward(reward), duplicate: true };
    }

    await this.prisma.referralReward.update({
      where: { id: reward.id },
      data: { status: "QUALIFIED" },
    });

    const referrer = await this.requireUser(attribution.referrerId);
    await this.ensureUsdLiability(referrer.id, referrer.email);
    await this.ledger.ensureSystemAccounts();
    const userAccount = await this.ledger.requireUserLiability(referrer.id, "USD");
    const clearing = await this.ledger.requireSystemAccount("house:clearing:USD");
    const lines = buildUsdDepositLegs({
      clearingAccountId: clearing.id,
      userLiabilityAccountId: userAccount.id,
      amountMinor: reward.amountMinor,
    });

    const journal = await this.ledger.postJournal({
      idempotencyKey: `referral-pay:${reward.idempotencyKey}`,
      memo: "Referral reward",
      referenceType: "referral_reward",
      referenceId: reward.id,
      actorId: referrer.id,
      lines,
      walletDeltas: [
        {
          userId: referrer.id,
          assetCode: "USD",
          deltaAvailable: reward.amountMinor,
        },
      ],
    });

    const paid = await this.prisma.referralReward.update({
      where: { id: reward.id },
      data: {
        status: "PAID",
        journalEntryId: journal.id,
        paidAt: new Date(),
      },
    });

    await this.audit.record({
      actorId: referrer.id,
      action: "referrals.reward.paid",
      entityType: "referral_reward",
      entityId: paid.id,
      metadata: {
        amountMinor: paid.amountMinor.toString(),
        refereeId: input.refereeUserId,
      },
    });

    return { reward: this.serializeReward(paid), duplicate: false };
  }

  async summary(userId: string) {
    await this.requireUser(userId);
    const [code, attributions, rewards] = await Promise.all([
      this.prisma.referralCode.findUnique({ where: { userId } }),
      this.prisma.referralAttribution.findMany({
        where: { referrerId: userId },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      this.prisma.referralReward.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
    ]);
    return {
      code: code?.code ?? null,
      invited: attributions.length,
      rewards: rewards.map((r) => this.serializeReward(r)),
    };
  }

  private serializeReward(r: {
    id: string;
    amountMinor: bigint;
    assetCode: string;
    status: string;
    refereeId: string | null;
    paidAt: Date | null;
    createdAt: Date;
  }) {
    return {
      id: r.id,
      amountMinor: r.amountMinor.toString(),
      assetCode: r.assetCode,
      status: r.status,
      refereeId: r.refereeId,
      paidAt: r.paidAt,
      createdAt: r.createdAt,
    };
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
