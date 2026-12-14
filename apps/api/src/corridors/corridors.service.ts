import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  CORRIDOR_FLAG,
  EXPANSION_CONVERT_PAIRS,
  EXPANSION_COUNTRIES,
  EXPANSION_HOME_FIAT,
  EXPANSION_PHONE_PREFIX,
  LAUNCH_COUNTRIES,
  HOME_FIAT,
  type AssetCode,
  type ExpansionCountry,
  type FeatureFlagKey,
} from "@bitajo/shared";
import { createExpansionCorridorAdapter } from "@bitajo/partners";
import { PrismaService } from "../prisma/prisma.service";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import { LedgerService } from "../ledger/ledger.service";
import { AuditService } from "../common/audit/audit.service";
import { PinService } from "../auth/pin.service";
import { buildPayoutLegs } from "../domain/money-rails";
import { incr } from "../common/observability/observability";

@Injectable()
export class CorridorsService {
  constructor(
    private readonly flags: FeatureFlagsService,
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly audit: AuditService,
    private readonly pin: PinService,
  ) {}

  async list() {
    const live = LAUNCH_COUNTRIES.map((c) => ({
      countryCode: c,
      homeFiat: HOME_FIAT[c],
      status: "live" as const,
      corridorFlag: null,
      enabled: true,
    }));

    const expansion = [];
    for (const c of EXPANSION_COUNTRIES) {
      const flag = CORRIDOR_FLAG[c];
      const enabled = await this.flags.isEnabled(flag);
      incr("corridor.flag_check", { country: c, enabled: String(enabled) });
      expansion.push({
        countryCode: c,
        homeFiat: EXPANSION_HOME_FIAT[c],
        phonePrefix: EXPANSION_PHONE_PREFIX[c],
        status: enabled ? ("enabled" as const) : ("scaffolded_off" as const),
        corridorFlag: flag,
        enabled,
        depositFlag: `deposits.${EXPANSION_HOME_FIAT[c].toLowerCase()}` as FeatureFlagKey,
        payoutFlag: `payouts.${EXPANSION_HOME_FIAT[c].toLowerCase()}` as FeatureFlagKey,
      });
    }

    return {
      live,
      expansion,
      expansionConvertPairs: EXPANSION_CONVERT_PAIRS,
      note: "NG+GH remain launch markets. KES/ZAR/UGX/RWF ledger + VA/payout/webhook rails exist and stay feature-flagged OFF until enabled.",
    };
  }

  /** Smoke the mock adapter only when corridor flag is on */
  async smokeTest(countryCode: ExpansionCountry) {
    const flag = CORRIDOR_FLAG[countryCode];
    const enabled = await this.flags.isEnabled(flag);
    if (!enabled) {
      throw new ForbiddenException(
        `Corridor ${countryCode} disabled (${flag}). Enable flag to exercise scaffold.`,
      );
    }

    const adapter = createExpansionCorridorAdapter(
      countryCode,
      process.env.EXPANSION_ADAPTER_MODE,
    );
    const va = await adapter.createVirtualAccount({
      userId: "smoke-user",
      countryCode,
      assetCode: EXPANSION_HOME_FIAT[countryCode],
      accountName: "Bitajo Smoke",
    });
    return {
      countryCode,
      enabled: true,
      provider: adapter.provider,
      sampleVa: va,
    };
  }

  async createVirtualAccount(input: {
    userId: string;
    countryCode: ExpansionCountry;
    accountName: string;
  }) {
    const flag = CORRIDOR_FLAG[input.countryCode];
    if (!(await this.flags.isEnabled(flag))) {
      throw new ForbiddenException(`Corridor ${input.countryCode} disabled (${flag})`);
    }
    const depositFlag =
      `deposits.${EXPANSION_HOME_FIAT[input.countryCode].toLowerCase()}` as FeatureFlagKey;
    if (!(await this.flags.isEnabled(depositFlag))) {
      throw new ForbiddenException(`Deposits disabled (${depositFlag})`);
    }
    const user = await this.prisma.user.findUnique({ where: { id: input.userId } });
    if (!user) throw new NotFoundException("User not found");

    const assetCode = EXPANSION_HOME_FIAT[input.countryCode];
    const existing = await this.prisma.virtualAccount.findFirst({
      where: {
        userId: input.userId,
        countryCode: input.countryCode,
        assetCode,
        active: true,
      },
    });
    if (existing) {
      return {
        provider: existing.provider,
        accountNumber: existing.accountNumber,
        bankName: existing.bankName,
        accountName: existing.accountName,
        providerRef: existing.id,
        currency: existing.assetCode,
      };
    }

    const adapter = createExpansionCorridorAdapter(
      input.countryCode,
      process.env.EXPANSION_ADAPTER_MODE,
    );
    const issued = await adapter.createVirtualAccount({
      userId: input.userId,
      countryCode: input.countryCode,
      assetCode,
      accountName: input.accountName,
    });

    await this.ensureExpansionLiability(input.userId, user.email, assetCode);
    const stored = await this.prisma.virtualAccount.create({
      data: {
        userId: input.userId,
        countryCode: input.countryCode,
        assetCode,
        provider: issued.provider,
        accountNumber: issued.accountNumber,
        bankName: issued.bankName,
        accountName: issued.accountName,
      },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "corridor.va.issued",
      entityType: "virtual_account",
      entityId: stored.id,
      metadata: {
        countryCode: input.countryCode,
        provider: issued.provider,
        last4: issued.accountNumber.slice(-4),
      },
    });

    return issued;
  }

  async nameEnquiry(input: {
    countryCode: ExpansionCountry;
    bankCode: string;
    accountNumber: string;
  }) {
    if (!(await this.flags.isEnabled(CORRIDOR_FLAG[input.countryCode]))) {
      throw new ForbiddenException(`Corridor ${input.countryCode} disabled`);
    }
    const adapter = createExpansionCorridorAdapter(
      input.countryCode,
      process.env.EXPANSION_ADAPTER_MODE,
    );
    return adapter.nameEnquiry(input);
  }

  async initiatePayout(input: {
    userId: string;
    countryCode: ExpansionCountry;
    amountMinor: string;
    bankCode: string;
    accountNumber: string;
    accountName: string;
    idempotencyKey: string;
    pin: string;
  }) {
    const payoutFlag =
      `payouts.${EXPANSION_HOME_FIAT[input.countryCode].toLowerCase()}` as FeatureFlagKey;
    if (!(await this.flags.isEnabled(CORRIDOR_FLAG[input.countryCode]))) {
      throw new ForbiddenException(`Corridor ${input.countryCode} disabled`);
    }
    if (!(await this.flags.isEnabled(payoutFlag))) {
      throw new ForbiddenException(`Payouts disabled (${payoutFlag})`);
    }
    await this.pin.assertPin(input.userId, input.pin);

    const user = await this.prisma.user.findUnique({ where: { id: input.userId } });
    if (!user) throw new NotFoundException("User not found");

    const assetCode = EXPANSION_HOME_FIAT[input.countryCode] as AssetCode;
    const amountMinor = BigInt(input.amountMinor);
    if (amountMinor <= 0n) throw new BadRequestException("Invalid amount");

    const existing = await this.prisma.payout.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    });
    if (existing) {
      return {
        payout: {
          id: existing.id,
          status: existing.status,
          amountMinor: existing.amountMinor.toString(),
          assetCode: existing.assetCode,
          providerRef: existing.providerRef,
        },
        duplicate: true,
      };
    }

    await this.ensureExpansionLiability(input.userId, user.email, assetCode);
    const wallet = await this.prisma.wallet.findUnique({
      where: { userId_assetCode: { userId: input.userId, assetCode } },
    });
    if (!wallet || wallet.availableMinor < amountMinor) {
      throw new BadRequestException("Insufficient balance");
    }

    const adapter = createExpansionCorridorAdapter(
      input.countryCode,
      process.env.EXPANSION_ADAPTER_MODE,
    );
    const submitted = await adapter.initiatePayout({
      idempotencyKey: input.idempotencyKey,
      countryCode: input.countryCode,
      assetCode: EXPANSION_HOME_FIAT[input.countryCode],
      amountMinor,
      bankCode: input.bankCode,
      accountNumber: input.accountNumber,
      accountName: input.accountName,
      narration: `Bitajo ${assetCode} payout`,
    });

    await this.ledger.ensureSystemAccounts();
    const userAccount = await this.ledger.requireUserLiability(input.userId, assetCode);
    const clearing = await this.ledger.requireSystemAccount(`house:clearing:${assetCode}`);
    const fees = await this.ledger.requireSystemAccount(`house:fees:${assetCode}`);
    const lines = buildPayoutLegs({
      clearingAccountId: clearing.id,
      userLiabilityAccountId: userAccount.id,
      feeRevenueAccountId: fees.id,
      amountMinor,
      feeMinor: 0n,
      assetCode,
    });
    const journal = await this.ledger.postJournal({
      idempotencyKey: `corridor-payout:${input.idempotencyKey}`,
      memo: `Expansion payout ${assetCode}`,
      referenceType: "payout",
      actorId: input.userId,
      lines,
      walletDeltas: [
        { userId: input.userId, assetCode, deltaAvailable: -amountMinor },
      ],
    });

    const payout = await this.prisma.payout.create({
      data: {
        userId: input.userId,
        assetCode,
        amountMinor,
        feeMinor: 0n,
        status: submitted.status === "submitted" ? "SUBMITTED" : "FAILED",
        provider: submitted.provider,
        providerRef: submitted.providerRef,
        countryCode: input.countryCode,
        idempotencyKey: input.idempotencyKey,
        journalEntryId: journal.id,
      },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "corridor.payout.submitted",
      entityType: "payout",
      entityId: payout.id,
      metadata: {
        countryCode: input.countryCode,
        amountMinor: amountMinor.toString(),
        provider: submitted.provider,
      },
    });

    return {
      payout: {
        id: payout.id,
        status: payout.status,
        amountMinor: payout.amountMinor.toString(),
        assetCode: payout.assetCode,
        providerRef: payout.providerRef,
      },
      duplicate: false,
    };
  }

  private async ensureExpansionLiability(
    userId: string,
    email: string,
    assetCode: AssetCode,
  ) {
    await this.prisma.wallet.upsert({
      where: { userId_assetCode: { userId, assetCode } },
      create: { userId, assetCode },
      update: {},
    });
    const code = `user:${email.toLowerCase()}:${assetCode}`;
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
}
