import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { createFiatAdapter, createCustodianAdapter } from "@bitajo/partners";
import {
  HOME_FIAT,
  type AssetCode,
  type LaunchCountry,
} from "@bitajo/shared";
import { Prisma, type CountryCode } from "@bitajo/db";
import { PrismaService } from "../prisma/prisma.service";
import { LedgerService } from "../ledger/ledger.service";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import { AuditService } from "../common/audit/audit.service";
import { PinService } from "../auth/pin.service";
import { buildDepositLegs, buildPayoutLegs } from "../domain/money-rails";
import { assertKycAtLeast } from "../common/kyc-gate";
import { assertFraudAllow, scoreFraudStub } from "../domain/fraud";
import { ReferralsService } from "../referrals/referrals.service";

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly flags: FeatureFlagsService,
    private readonly audit: AuditService,
    private readonly pin: PinService,
    private readonly referrals: ReferralsService,
  ) {}

  async nameEnquiry(input: {
    userId: string;
    bankCode: string;
    accountNumber: string;
  }) {
    const user = await this.requireUser(input.userId);
    const country = user.countryCode as LaunchCountry;
    const adapter = createFiatAdapter(country, process.env.FIAT_ADAPTER_MODE);
    return adapter.nameEnquiry({
      countryCode: country,
      bankCode: input.bankCode,
      accountNumber: input.accountNumber,
    });
  }

  async upsertBankAccount(input: {
    userId: string;
    bankCode: string;
    accountNumber: string;
    accountName?: string;
  }) {
    const user = await this.requireUser(input.userId);
    const country = user.countryCode as LaunchCountry;
    const enquiry = await this.nameEnquiry(input);
    const accountName = input.accountName ?? enquiry.accountName;

    return this.prisma.bankAccount.upsert({
      where: {
        userId_countryCode_bankCode_accountNumber: {
          userId: input.userId,
          countryCode: country,
          bankCode: input.bankCode,
          accountNumber: input.accountNumber,
        },
      },
      create: {
        userId: input.userId,
        countryCode: country,
        bankCode: input.bankCode,
        accountNumber: input.accountNumber,
        accountName,
        verified: enquiry.matched,
      },
      update: {
        accountName,
        verified: enquiry.matched,
      },
    });
  }

  /** Credit user from VA deposit (called by webhook or ops). Idempotent on provider+ref. */
  async creditFiatDeposit(input: {
    userId: string;
    amountMinor: bigint;
    provider: string;
    providerRef: string;
    countryCode: CountryCode;
    rawPayload?: Record<string, unknown>;
  }) {
    const user = await this.requireUser(input.userId);
    const expansion =
      input.countryCode === "KE" ||
      input.countryCode === "ZA" ||
      input.countryCode === "UG" ||
      input.countryCode === "RW";
    if (!expansion && user.countryCode !== input.countryCode) {
      throw new BadRequestException("Deposit country mismatch");
    }
    const country = input.countryCode;
    const assetCode = (
      country === "NG"
        ? "NGN"
        : country === "GH"
          ? "GHS"
          : country === "KE"
            ? "KES"
            : country === "ZA"
              ? "ZAR"
              : country === "UG"
                ? "UGX"
                : country === "RW"
                  ? "RWF"
                  : HOME_FIAT[user.countryCode as LaunchCountry]
    ) as AssetCode;
    if (country === "NG" || country === "GH") {
      await this.flags.assertEnabled(
        country === "NG" ? "deposits.ngn" : "deposits.ghs",
        country,
      );
    } else if (expansion) {
      const flag =
        country === "KE"
          ? "deposits.kes"
          : country === "ZA"
            ? "deposits.zar"
            : country === "UG"
              ? "deposits.ugx"
              : "deposits.rwf";
      await this.flags.assertEnabled(flag);
    }

    const existing = await this.prisma.deposit.findUnique({
      where: {
        provider_providerRef: {
          provider: input.provider,
          providerRef: input.providerRef,
        },
      },
    });
    if (existing) return { deposit: this.serializeDeposit(existing), duplicate: true };

    await this.ledger.ensureSystemAccounts();
    if (expansion) {
      const existingWallet = await this.prisma.wallet.findUnique({
        where: { userId_assetCode: { userId: input.userId, assetCode } },
      });
      if (!existingWallet) {
        await this.prisma.wallet.create({
          data: { userId: input.userId, assetCode },
        });
      }
      const liability = await this.prisma.ledgerAccount.findFirst({
        where: {
          userId: input.userId,
          assetCode,
          accountType: "USER_LIABILITY",
        },
      });
      if (!liability) {
        await this.prisma.ledgerAccount.create({
          data: {
            userId: input.userId,
            code: `user:${user.email.toLowerCase()}:${assetCode}`,
            name: `User ${assetCode} liability`,
            assetCode,
            accountType: "USER_LIABILITY",
          },
        });
      }
    }
    const userAccount = await this.ledger.requireUserLiability(input.userId, assetCode);
    const clearing = await this.ledger.requireSystemAccount(`house:clearing:${assetCode}`);

    const lines = buildDepositLegs({
      clearingAccountId: clearing.id,
      userLiabilityAccountId: userAccount.id,
      amountMinor: input.amountMinor,
      assetCode,
    });

    const deposit = await this.prisma.deposit.create({
      data: {
        userId: input.userId,
        assetCode,
        amountMinor: input.amountMinor,
        status: "PENDING",
        provider: input.provider,
        providerRef: input.providerRef,
        countryCode: input.countryCode,
        rawPayload: (input.rawPayload as Prisma.InputJsonValue) ?? undefined,
      },
    });

    const journal = await this.ledger.postJournal({
      idempotencyKey: `deposit:${input.provider}:${input.providerRef}`,
      memo: `Fiat deposit ${assetCode}`,
      referenceType: "deposit",
      referenceId: deposit.id,
      actorId: input.userId,
      lines,
      walletDeltas: [
        { userId: input.userId, assetCode, deltaAvailable: input.amountMinor },
      ],
    });

    const credited = await this.prisma.deposit.update({
      where: { id: deposit.id },
      data: { status: "CREDITED", journalEntryId: journal.id },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "deposit.credited",
      entityType: "deposit",
      entityId: credited.id,
      metadata: {
        amountMinor: input.amountMinor.toString(),
        assetCode,
        providerRef: input.providerRef,
      },
    });

    // First successful fiat deposit qualifies referral reward (best-effort)
    try {
      await this.referrals.qualifyAndPay({
        refereeUserId: input.userId,
        idempotencyKey: `ref-auto:${credited.id}`,
      });
    } catch {
      // No attribution or already paid — ignore
    }

    return {
      deposit: this.serializeDeposit(credited),
      duplicate: false,
      journalEntryId: journal.id,
    };
  }

  /** Credit crypto deposit after custodian webhook. */
  async creditCryptoDeposit(input: {
    userId: string;
    assetCode: "BTC" | "ETH" | "USDT" | "USDC";
    amountMinor: bigint;
    provider: string;
    providerRef: string;
    rawPayload?: Record<string, unknown>;
  }) {
    await this.flags.assertEnabled("crypto.deposit");
    await this.requireUser(input.userId);

    const existing = await this.prisma.deposit.findUnique({
      where: {
        provider_providerRef: {
          provider: input.provider,
          providerRef: input.providerRef,
        },
      },
    });
    if (existing) return { deposit: this.serializeDeposit(existing), duplicate: true };

    await this.ledger.ensureSystemAccounts();
    const userAccount = await this.ledger.requireUserLiability(
      input.userId,
      input.assetCode,
    );
    const inventory = await this.ledger.requireSystemAccount(
      `house:inventory:${input.assetCode}`,
    );

    // Inventory ↑ (debit), user liability ↑ (credit)
    const lines = [
      {
        ledgerAccountId: inventory.id,
        amountMinor: input.amountMinor,
        assetCode: input.assetCode as AssetCode,
      },
      {
        ledgerAccountId: userAccount.id,
        amountMinor: -input.amountMinor,
        assetCode: input.assetCode as AssetCode,
      },
    ];

    const deposit = await this.prisma.deposit.create({
      data: {
        userId: input.userId,
        assetCode: input.assetCode,
        amountMinor: input.amountMinor,
        status: "PENDING",
        provider: input.provider,
        providerRef: input.providerRef,
        rawPayload: (input.rawPayload as Prisma.InputJsonValue) ?? undefined,
      },
    });

    const journal = await this.ledger.postJournal({
      idempotencyKey: `deposit:${input.provider}:${input.providerRef}`,
      memo: `Crypto deposit ${input.assetCode}`,
      referenceType: "deposit",
      referenceId: deposit.id,
      actorId: input.userId,
      lines,
      walletDeltas: [
        {
          userId: input.userId,
          assetCode: input.assetCode,
          deltaAvailable: input.amountMinor,
        },
      ],
    });

    const credited = await this.prisma.deposit.update({
      where: { id: deposit.id },
      data: { status: "CREDITED", journalEntryId: journal.id },
    });

    return {
      deposit: this.serializeDeposit(credited),
      duplicate: false,
      journalEntryId: journal.id,
    };
  }

  async initiatePayout(input: {
    userId: string;
    amountMinor: string;
    bankCode: string;
    accountNumber: string;
    idempotencyKey: string;
    pin: string;
  }) {
    await this.pin.assertPin(input.userId, input.pin);
    const user = await this.requireUser(input.userId);
    assertKycAtLeast(user.kycTier, "L1", "bank payout", user.staffRole);
    await this.assertNoNewDeviceCoolDown(input.userId);
    const country = user.countryCode as LaunchCountry;
    const assetCode = HOME_FIAT[country];
    await this.flags.assertEnabled(
      country === "NG" ? "payouts.ngn" : "payouts.ghs",
      country,
    );

    const amountMinor = BigInt(input.amountMinor);
    if (amountMinor <= 0n) throw new BadRequestException("Invalid amount");

    const fraudAdvanced = await this.flags.isEnabled("fraud.advanced", country);
    const fraud = scoreFraudStub(
      {
        userId: input.userId,
        action: "payout",
        amountMinor,
        assetCode,
        userCountry: country,
      },
      fraudAdvanced,
    );
    if (fraud.disposition === "review") {
      await this.audit.record({
        actorId: input.userId,
        action: "fraud.review",
        entityType: "payout",
        metadata: { score: fraud.score, signals: fraud.signals },
      });
    }
    try {
      assertFraudAllow(fraud);
    } catch {
      throw new BadRequestException(`Blocked by fraud controls: ${fraud.reason}`);
    }

    const existing = await this.prisma.payout.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    });
    if (existing) return { payout: this.serializePayout(existing), duplicate: true };

    const wallet = await this.prisma.wallet.findUnique({
      where: {
        userId_assetCode: { userId: input.userId, assetCode },
      },
    });
    if (!wallet || wallet.availableMinor < amountMinor) {
      throw new BadRequestException("Insufficient balance");
    }

    const bank = await this.upsertBankAccount({
      userId: input.userId,
      bankCode: input.bankCode,
      accountNumber: input.accountNumber,
    });

    const feeMinor = 0n;
    await this.ledger.ensureSystemAccounts();
    const userAccount = await this.ledger.requireUserLiability(input.userId, assetCode);
    const clearing = await this.ledger.requireSystemAccount(`house:clearing:${assetCode}`);
    const fees = await this.ledger.requireSystemAccount(`house:fees:${assetCode}`);

    const lines = buildPayoutLegs({
      clearingAccountId: clearing.id,
      userLiabilityAccountId: userAccount.id,
      feeRevenueAccountId: fees.id,
      amountMinor,
      feeMinor,
      assetCode,
    });

    const payout = await this.prisma.payout.create({
      data: {
        userId: input.userId,
        assetCode,
        amountMinor,
        feeMinor,
        status: "PENDING",
        provider: "pending",
        countryCode: country,
        idempotencyKey: input.idempotencyKey,
        bankAccountId: bank.id,
      },
    });

    const journal = await this.ledger.postJournal({
      idempotencyKey: `payout:${input.idempotencyKey}`,
      memo: `Bank payout ${assetCode}`,
      referenceType: "payout",
      referenceId: payout.id,
      actorId: input.userId,
      lines,
      walletDeltas: [
        { userId: input.userId, assetCode, deltaAvailable: -(amountMinor + feeMinor) },
      ],
    });

    const adapter = createFiatAdapter(country, process.env.FIAT_ADAPTER_MODE);
    const result = await adapter.initiatePayout({
      idempotencyKey: input.idempotencyKey,
      countryCode: country,
      assetCode,
      amountMinor,
      bankCode: bank.bankCode,
      accountNumber: bank.accountNumber,
      accountName: bank.accountName,
      narration: `Sawa payout ${payout.id}`,
    });

    const updated = await this.prisma.payout.update({
      where: { id: payout.id },
      data: {
        provider: result.provider,
        providerRef: result.providerRef,
        status: result.status === "submitted" ? "SUBMITTED" : "FAILED",
        journalEntryId: journal.id,
      },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "payout.initiated",
      entityType: "payout",
      entityId: updated.id,
      metadata: {
        amountMinor: amountMinor.toString(),
        assetCode,
        status: updated.status,
      },
    });

    return { payout: this.serializePayout(updated), duplicate: false };
  }

  async issueCryptoAddress(input: {
    userId: string;
    assetCode: "BTC" | "ETH" | "USDT" | "USDC";
    network?: string;
  }) {
    await this.flags.assertEnabled("crypto.deposit");
    await this.requireUser(input.userId);
    const network =
      input.network ??
      (input.assetCode === "BTC" ? "bitcoin" : "ethereum");

    const existing = await this.prisma.cryptoAddress.findFirst({
      where: {
        userId: input.userId,
        assetCode: input.assetCode,
        network,
      },
    });
    if (existing) return existing;

    const custodian = createCustodianAdapter(
      process.env.CUSTODIAN_ADAPTER_MODE,
    );
    const addr = await custodian.createDepositAddress({
      userId: input.userId,
      assetCode: input.assetCode,
      network,
    });

    return this.prisma.cryptoAddress.create({
      data: {
        userId: input.userId,
        assetCode: input.assetCode,
        network: addr.network,
        address: addr.address,
        memo: addr.memo,
        provider: addr.provider,
      },
    });
  }

  async simulateFiatDeposit(input: {
    userId: string;
    amountMinor: string;
    providerRef: string;
  }) {
    const mode = (
      process.env.FIAT_ADAPTER_MODE ??
      process.env.PARTNERS_MODE ??
      "live"
    )
      .trim()
      .toLowerCase();
    if (mode !== "mock" || process.env.NODE_ENV === "production") {
      throw new BadRequestException(
        "Fiat simulate-deposit is disabled when live rails or production are configured — use partner webhooks",
      );
    }
    const user = await this.requireUser(input.userId);
    return this.creditFiatDeposit({
      userId: input.userId,
      amountMinor: BigInt(input.amountMinor),
      provider: user.countryCode === "NG" ? "mock-ng-fiat" : "mock-gh-fiat",
      providerRef: input.providerRef,
      countryCode: user.countryCode,
      rawPayload: { simulated: true },
    });
  }

  async initiateCryptoWithdraw(input: {
    userId: string;
    assetCode: "BTC" | "ETH" | "USDT" | "USDC";
    network?: string;
    amountMinor: string;
    destinationAddress: string;
    memo?: string;
    pin: string;
    idempotencyKey: string;
  }) {
    await this.pin.assertPin(input.userId, input.pin);
    await this.flags.assertEnabled("crypto.withdraw");
    const user = await this.requireUser(input.userId);
    assertKycAtLeast(user.kycTier, "L1", "crypto withdraw", user.staffRole);
    await this.assertNoNewDeviceCoolDown(input.userId);

    const amountMinor = BigInt(input.amountMinor);
    if (amountMinor <= 0n) throw new BadRequestException("Invalid amount");
    if (!input.destinationAddress.trim()) {
      throw new BadRequestException("Destination address required");
    }

    const existing = await this.prisma.cryptoWithdrawal.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    });
    if (existing) {
      return { withdrawal: this.serializeCryptoWithdraw(existing), duplicate: true };
    }

    const network =
      input.network ??
      (input.assetCode === "BTC" ? "bitcoin" : "ethereum");

    const wallet = await this.prisma.wallet.findUnique({
      where: {
        userId_assetCode: { userId: input.userId, assetCode: input.assetCode },
      },
    });
    if (!wallet || wallet.availableMinor < amountMinor) {
      throw new BadRequestException("Insufficient balance");
    }

    await this.ledger.ensureSystemAccounts();
    const userAccount = await this.ledger.requireUserLiability(
      input.userId,
      input.assetCode,
    );
    const inventory = await this.ledger.requireSystemAccount(
      `house:inventory:${input.assetCode}`,
    );

    // User liability ↓, inventory ↓ (mirror of deposit)
    const lines = [
      {
        ledgerAccountId: userAccount.id,
        amountMinor,
        assetCode: input.assetCode as AssetCode,
      },
      {
        ledgerAccountId: inventory.id,
        amountMinor: -amountMinor,
        assetCode: input.assetCode as AssetCode,
      },
    ];

    const withdrawal = await this.prisma.cryptoWithdrawal.create({
      data: {
        userId: input.userId,
        assetCode: input.assetCode,
        network,
        amountMinor,
        destinationAddress: input.destinationAddress.trim(),
        memo: input.memo,
        status: "PENDING",
        provider: "pending",
        idempotencyKey: input.idempotencyKey,
      },
    });

    const journal = await this.ledger.postJournal({
      idempotencyKey: `crypto-withdraw:${input.idempotencyKey}`,
      memo: `Crypto withdraw ${input.assetCode}`,
      referenceType: "crypto_withdrawal",
      referenceId: withdrawal.id,
      actorId: input.userId,
      lines,
      walletDeltas: [
        {
          userId: input.userId,
          assetCode: input.assetCode,
          deltaAvailable: -amountMinor,
        },
      ],
    });

    const custodian = createCustodianAdapter(process.env.CUSTODIAN_ADAPTER_MODE);
    const result = await custodian.initiateWithdraw({
      idempotencyKey: input.idempotencyKey,
      assetCode: input.assetCode,
      network,
      amountMinor,
      destinationAddress: input.destinationAddress.trim(),
      memo: input.memo,
    });

    const updated = await this.prisma.cryptoWithdrawal.update({
      where: { id: withdrawal.id },
      data: {
        provider: result.provider,
        providerRef: result.providerRef,
        status: result.status === "failed" ? "FAILED" : "SUBMITTED",
        journalEntryId: journal.id,
      },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "crypto.withdraw.initiated",
      entityType: "crypto_withdrawal",
      entityId: updated.id,
      metadata: {
        assetCode: input.assetCode,
        amountMinor: amountMinor.toString(),
        status: updated.status,
      },
    });

    return { withdrawal: this.serializeCryptoWithdraw(updated), duplicate: false };
  }

  async listHistory(userId: string) {
    await this.requireUser(userId);
    const [deposits, payouts, quotes, cryptoWithdrawals, transfers] =
      await Promise.all([
        this.prisma.deposit.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 50,
        }),
        this.prisma.payout.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 50,
        }),
        this.prisma.quote.findMany({
          where: { userId, status: "ACCEPTED" },
          orderBy: { createdAt: "desc" },
          take: 50,
        }),
        this.prisma.cryptoWithdrawal.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 50,
        }),
        this.prisma.transfer.findMany({
          where: { OR: [{ fromUserId: userId }, { toUserId: userId }] },
          orderBy: { createdAt: "desc" },
          take: 50,
        }),
      ]);

    const items = [
      ...deposits.map((d) => ({
        type: "deposit" as const,
        id: d.id,
        assetCode: d.assetCode,
        amountMinor: d.amountMinor.toString(),
        status: d.status,
        createdAt: d.createdAt,
        direction: "in" as const,
      })),
      ...payouts.map((p) => ({
        type: "payout" as const,
        id: p.id,
        assetCode: p.assetCode,
        amountMinor: p.amountMinor.toString(),
        status: p.status,
        createdAt: p.createdAt,
        direction: "out" as const,
      })),
      ...quotes.map((q) => ({
        type: "convert" as const,
        id: q.id,
        assetCode: q.toAsset,
        amountMinor: q.toAmountMinor.toString(),
        status: q.status,
        createdAt: q.createdAt,
        pair: q.pair,
        direction: "in" as const,
      })),
      ...cryptoWithdrawals.map((w) => ({
        type: "crypto_withdraw" as const,
        id: w.id,
        assetCode: w.assetCode,
        amountMinor: w.amountMinor.toString(),
        status: w.status,
        createdAt: w.createdAt,
        direction: "out" as const,
      })),
      ...transfers.map((t) => ({
        type: "transfer" as const,
        id: t.id,
        assetCode: t.assetCode,
        amountMinor: t.amountMinor.toString(),
        status: t.status,
        createdAt: t.createdAt,
        direction: (t.toUserId === userId ? "in" : "out") as "in" | "out",
      })),
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return { items };
  }

  private serializeDeposit(d: {
    id: string;
    userId: string;
    assetCode: string;
    amountMinor: bigint;
    status: string;
    provider: string;
    providerRef: string;
    countryCode: string | null;
    journalEntryId: string | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: d.id,
      userId: d.userId,
      assetCode: d.assetCode,
      amountMinor: d.amountMinor.toString(),
      status: d.status,
      provider: d.provider,
      providerRef: d.providerRef,
      countryCode: d.countryCode,
      journalEntryId: d.journalEntryId,
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
    };
  }

  private serializeCryptoWithdraw(w: {
    id: string;
    assetCode: string;
    network: string;
    amountMinor: bigint;
    destinationAddress: string;
    status: string;
    provider: string;
    providerRef: string | null;
    idempotencyKey: string;
    createdAt: Date;
  }) {
    return {
      ...w,
      amountMinor: w.amountMinor.toString(),
    };
  }

  private serializePayout(p: {
    id: string;
    amountMinor: bigint;
    feeMinor: bigint;
    status: string;
    assetCode: string;
    provider: string;
    providerRef: string | null;
    idempotencyKey: string;
    createdAt: Date;
  }) {
    return {
      ...p,
      amountMinor: p.amountMinor.toString(),
      feeMinor: p.feeMinor.toString(),
    };
  }

  private async requireUser(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    return user;
  }

  /** 24h cool-down after new-device login before high-risk withdraws. Staff exempt. */
  private async assertNoNewDeviceCoolDown(userId: string) {
    const staff = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { staffRole: true },
    });
    if (staff?.staffRole) return;
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const hit = await this.prisma.auditEvent.findFirst({
      where: {
        actorId: userId,
        action: "auth.new_device",
        createdAt: { gte: since },
      },
    });
    if (hit) {
      throw new BadRequestException(
        "New device cool-down: withdrawals locked for 24 hours after first login on this device",
      );
    }
  }
}
