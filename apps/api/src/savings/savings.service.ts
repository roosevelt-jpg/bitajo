import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  SAVINGS_ASSETS,
  SAVINGS_INTERVALS,
  type AssetCode,
  type SavingsAsset,
  type SavingsInterval,
} from "@bitajo/shared";
import { PrismaService } from "../prisma/prisma.service";
import { LedgerService } from "../ledger/ledger.service";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import { AuditService } from "../common/audit/audit.service";
import {
  buildSavingsLockLegs,
  buildSavingsUnlockLegs,
  nextSavingsRunAt,
} from "../domain/money-rails";

@Injectable()
export class SavingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly flags: FeatureFlagsService,
    private readonly audit: AuditService,
  ) {}

  async createPlan(input: {
    userId: string;
    assetCode: string;
    amountMinor: string;
    interval: string;
    label?: string;
    goalTargetMinor?: string;
  }) {
    const user = await this.requireUser(input.userId);
    await this.flags.assertEnabled("savings.auto", user.countryCode as "NG" | "GH");

    if (!(SAVINGS_ASSETS as readonly string[]).includes(input.assetCode)) {
      throw new BadRequestException("Savings asset must be USD or BTC");
    }
    if (!(SAVINGS_INTERVALS as readonly string[]).includes(input.interval)) {
      throw new BadRequestException("Invalid savings interval");
    }
    const amountMinor = BigInt(input.amountMinor);
    if (amountMinor <= 0n) throw new BadRequestException("Invalid amount");
    const goalTargetMinor = input.goalTargetMinor
      ? BigInt(input.goalTargetMinor)
      : null;
    if (goalTargetMinor !== null && goalTargetMinor <= 0n) {
      throw new BadRequestException("Invalid goal target");
    }

    const assetCode = input.assetCode as SavingsAsset;
    await this.ensureSavingsHoldAccount(user.id, user.email, assetCode);

    const plan = await this.prisma.savingsPlan.create({
      data: {
        userId: user.id,
        assetCode,
        amountMinor,
        interval: input.interval as SavingsInterval,
        nextRunAt: nextSavingsRunAt(input.interval as SavingsInterval),
        label: input.label,
        goalTargetMinor,
        status: "ACTIVE",
      },
    });

    await this.audit.record({
      actorId: user.id,
      action: "savings.plan.create",
      entityType: "savings_plan",
      entityId: plan.id,
      metadata: {
        assetCode,
        amountMinor: amountMinor.toString(),
        interval: input.interval,
        goalTargetMinor: goalTargetMinor?.toString() ?? null,
      },
    });

    return { plan: this.serializePlan(plan) };
  }

  async listPlans(userId: string) {
    await this.requireUser(userId);
    const plans = await this.prisma.savingsPlan.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    return { items: plans.map((p) => this.serializePlan(p)) };
  }

  async pausePlan(userId: string, planId: string) {
    const plan = await this.requireOwnedPlan(userId, planId);
    const updated = await this.prisma.savingsPlan.update({
      where: { id: plan.id },
      data: { status: "PAUSED" },
    });
    return { plan: this.serializePlan(updated) };
  }

  async resumePlan(userId: string, planId: string) {
    const plan = await this.requireOwnedPlan(userId, planId);
    const updated = await this.prisma.savingsPlan.update({
      where: { id: plan.id },
      data: {
        status: "ACTIVE",
        nextRunAt: nextSavingsRunAt(plan.interval as SavingsInterval),
      },
    });
    return { plan: this.serializePlan(updated) };
  }

  /** Sweep all ACTIVE plans whose nextRunAt is due (scheduler entrypoint). */
  async runAllDue(now = new Date()) {
    const due = await this.prisma.savingsPlan.findMany({
      where: { status: "ACTIVE", nextRunAt: { lte: now } },
      take: 100,
      orderBy: { nextRunAt: "asc" },
    });
    const results: Array<{ planId: string; status: string; error?: string }> = [];
    for (const plan of due) {
      try {
        const res = await this.runDue({
          userId: plan.userId,
          planId: plan.id,
          idempotencyKey: `sched-${plan.id}-${plan.nextRunAt.toISOString()}`,
        });
        results.push({
          planId: plan.id,
          status: res.execution.status,
        });
      } catch (err) {
        results.push({
          planId: plan.id,
          status: "error",
          error: err instanceof Error ? err.message : "failed",
        });
      }
    }
    return { ran: results.length, results };
  }

  /** Execute one due savings debit (scheduler / manual run) */
  async runDue(input: { userId: string; planId: string; idempotencyKey: string }) {
    const user = await this.requireUser(input.userId);
    await this.flags.assertEnabled("savings.auto", user.countryCode as "NG" | "GH");
    const plan = await this.requireOwnedPlan(input.userId, input.planId);
    if (plan.status !== "ACTIVE") {
      throw new BadRequestException("Plan is not active");
    }

    const existing = await this.prisma.savingsExecution.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    });
    if (existing) {
      return { execution: this.serializeExecution(existing), duplicate: true };
    }

    const assetCode = plan.assetCode as AssetCode;
    const wallet = await this.prisma.wallet.findUnique({
      where: { userId_assetCode: { userId: input.userId, assetCode } },
    });
    if (!wallet || wallet.availableMinor < plan.amountMinor) {
      const skipped = await this.prisma.savingsExecution.create({
        data: {
          planId: plan.id,
          amountMinor: plan.amountMinor,
          assetCode,
          status: "SKIPPED",
          idempotencyKey: input.idempotencyKey,
          errorMessage: "Insufficient available balance",
        },
      });
      await this.prisma.savingsPlan.update({
        where: { id: plan.id },
        data: { nextRunAt: nextSavingsRunAt(plan.interval as SavingsInterval) },
      });
      return { execution: this.serializeExecution(skipped), duplicate: false };
    }

    const userLiability = await this.ledger.requireUserLiability(input.userId, assetCode);
    const savingsHold = await this.ensureSavingsHoldAccount(
      input.userId,
      user.email,
      assetCode as SavingsAsset,
    );
    const lines = buildSavingsLockLegs({
      userLiabilityAccountId: userLiability.id,
      savingsHoldAccountId: savingsHold.id,
      amountMinor: plan.amountMinor,
      assetCode,
    });

    const execution = await this.prisma.savingsExecution.create({
      data: {
        planId: plan.id,
        amountMinor: plan.amountMinor,
        assetCode,
        status: "PENDING",
        idempotencyKey: input.idempotencyKey,
      },
    });

    const journal = await this.ledger.postJournal({
      idempotencyKey: `savings:${input.idempotencyKey}`,
      memo: `Auto savings ${assetCode}`,
      referenceType: "savings_execution",
      referenceId: execution.id,
      actorId: input.userId,
      lines,
      walletDeltas: [
        {
          userId: input.userId,
          assetCode,
          deltaAvailable: -plan.amountMinor,
          deltaHeld: plan.amountMinor,
        },
      ],
    });

    const posted = await this.prisma.savingsExecution.update({
      where: { id: execution.id },
      data: { status: "POSTED", journalEntryId: journal.id },
    });
    await this.prisma.savingsPlan.update({
      where: { id: plan.id },
      data: { nextRunAt: nextSavingsRunAt(plan.interval as SavingsInterval) },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "savings.run",
      entityType: "savings_execution",
      entityId: posted.id,
      metadata: { amountMinor: plan.amountMinor.toString(), assetCode },
    });

    return { execution: this.serializeExecution(posted), duplicate: false };
  }

  async unlock(input: {
    userId: string;
    assetCode: string;
    amountMinor: string;
    idempotencyKey: string;
  }) {
    const user = await this.requireUser(input.userId);
    await this.flags.assertEnabled("savings.auto", user.countryCode as "NG" | "GH");
    if (!(SAVINGS_ASSETS as readonly string[]).includes(input.assetCode)) {
      throw new BadRequestException("Asset must be USD or BTC");
    }
    const assetCode = input.assetCode as SavingsAsset;
    const amountMinor = BigInt(input.amountMinor);
    if (amountMinor <= 0n) throw new BadRequestException("Invalid amount");

    const wallet = await this.prisma.wallet.findUnique({
      where: { userId_assetCode: { userId: input.userId, assetCode } },
    });
    if (!wallet || wallet.heldMinor < amountMinor) {
      throw new BadRequestException("Insufficient savings hold");
    }

    const userLiability = await this.ledger.requireUserLiability(input.userId, assetCode);
    const savingsHold = await this.ensureSavingsHoldAccount(
      input.userId,
      user.email,
      assetCode,
    );
    const lines = buildSavingsUnlockLegs({
      userLiabilityAccountId: userLiability.id,
      savingsHoldAccountId: savingsHold.id,
      amountMinor,
      assetCode,
    });

    const journal = await this.ledger.postJournal({
      idempotencyKey: `savings-unlock:${input.idempotencyKey}`,
      memo: `Unlock savings ${assetCode}`,
      referenceType: "savings_unlock",
      referenceId: input.idempotencyKey,
      actorId: input.userId,
      lines,
      walletDeltas: [
        {
          userId: input.userId,
          assetCode,
          deltaAvailable: amountMinor,
          deltaHeld: -amountMinor,
        },
      ],
    });

    return {
      journalEntryId: journal.id,
      amountMinor: amountMinor.toString(),
      assetCode,
    };
  }

  async listExecutions(userId: string, planId: string) {
    await this.requireOwnedPlan(userId, planId);
    const items = await this.prisma.savingsExecution.findMany({
      where: { planId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return { items: items.map((e) => this.serializeExecution(e)) };
  }

  private async ensureSavingsHoldAccount(
    userId: string,
    email: string,
    assetCode: SavingsAsset,
  ) {
    const code = `user:${email.toLowerCase()}:${assetCode}:savings`;
    const existing = await this.prisma.ledgerAccount.findUnique({ where: { code } });
    if (existing) return existing;
    return this.prisma.ledgerAccount.create({
      data: {
        userId,
        code,
        name: `User ${assetCode} savings hold`,
        assetCode,
        accountType: "USER_LIABILITY",
      },
    });
  }

  private serializePlan(p: {
    id: string;
    assetCode: string;
    amountMinor: bigint;
    interval: string;
    status: string;
    nextRunAt: Date;
    label: string | null;
    goalTargetMinor?: bigint | null;
    createdAt: Date;
  }) {
    return {
      id: p.id,
      assetCode: p.assetCode,
      amountMinor: p.amountMinor.toString(),
      interval: p.interval,
      status: p.status,
      nextRunAt: p.nextRunAt,
      label: p.label,
      goalTargetMinor: p.goalTargetMinor?.toString() ?? null,
      createdAt: p.createdAt,
    };
  }

  private serializeExecution(e: {
    id: string;
    planId: string;
    amountMinor: bigint;
    assetCode: string;
    status: string;
    idempotencyKey: string;
    errorMessage: string | null;
    createdAt: Date;
  }) {
    return {
      id: e.id,
      planId: e.planId,
      amountMinor: e.amountMinor.toString(),
      assetCode: e.assetCode,
      status: e.status,
      idempotencyKey: e.idempotencyKey,
      errorMessage: e.errorMessage,
      createdAt: e.createdAt,
    };
  }

  private async requireOwnedPlan(userId: string, planId: string) {
    const plan = await this.prisma.savingsPlan.findFirst({
      where: { id: planId, userId },
    });
    if (!plan) throw new NotFoundException("Savings plan not found");
    return plan;
  }

  private async requireUser(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    return user;
  }
}
