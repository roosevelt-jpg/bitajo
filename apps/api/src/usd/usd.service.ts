import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { createUsdRailAdapter } from "@bitajo/partners";
import type { LaunchCountry } from "@bitajo/shared";
import { PrismaService } from "../prisma/prisma.service";
import { LedgerService } from "../ledger/ledger.service";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import { AuditService } from "../common/audit/audit.service";
import { buildUsdDepositLegs, resourceDedupeStatus } from "../domain/money-rails";

@Injectable()
export class UsdService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly flags: FeatureFlagsService,
    private readonly audit: AuditService,
  ) {}

  async ensureReceiveAccount(userId: string) {
    const user = await this.requireUser(userId);
    const country = user.countryCode as LaunchCountry;
    await this.flags.assertEnabled("deposits.usd", country);
    await this.ensureUsdLiability(userId, user.email);

    const existing = await this.prisma.usdReceiveAccount.findFirst({
      where: { userId, active: true },
    });
    if (existing) return this.serializeAccount(existing);

    const adapter = createUsdRailAdapter(process.env.USD_ADAPTER_MODE);
    const issued = await adapter.createReceiveAccount({
      userId,
      accountName: `Bitajo ${user.email.split("@")[0]}`,
      countryCode: country,
    });

    const created = await this.prisma.usdReceiveAccount.create({
      data: {
        userId,
        provider: issued.provider,
        providerRef: issued.providerRef,
        accountNumber: issued.accountNumber,
        routingNumber: issued.routingNumber,
        bankName: issued.bankName,
        accountName: issued.accountName,
        swiftCode: issued.swiftCode,
      },
    });

    await this.audit.record({
      actorId: userId,
      action: "usd.receive_account.issued",
      entityType: "usd_receive_account",
      entityId: created.id,
      metadata: { provider: issued.provider, last4: issued.accountNumber.slice(-4) },
    });

    return this.serializeAccount(created);
  }

  async getReceiveAccount(userId: string) {
    await this.requireUser(userId);
    const account = await this.prisma.usdReceiveAccount.findFirst({
      where: { userId, active: true },
    });
    if (!account) throw new NotFoundException("No USD receive account");
    return this.serializeAccount(account);
  }

  /** Credit USD inbound — idempotent on provider+ref */
  async creditInbound(input: {
    userId: string;
    amountMinor: string;
    providerRef: string;
    source?: "simulate" | "webhook";
    rawPayload?: Record<string, unknown>;
  }) {
    const source = input.source ?? "simulate";
    if (source === "simulate") {
      const mode = (
        process.env.USD_ADAPTER_MODE ??
        process.env.PARTNERS_MODE ??
        "live"
      )
        .trim()
        .toLowerCase();
      if (mode !== "mock" || process.env.NODE_ENV === "production") {
        throw new BadRequestException(
          "USD simulate-inbound is disabled when a live rail or production is configured — use POST /webhooks/usd",
        );
      }
    }
    const user = await this.requireUser(input.userId);
    const country = user.countryCode as LaunchCountry;
    await this.flags.assertEnabled("deposits.usd", country);
    await this.ensureUsdLiability(input.userId, user.email);

    const amountMinor = BigInt(input.amountMinor);
    if (amountMinor <= 0n) throw new BadRequestException("Invalid amount");

    const adapter = createUsdRailAdapter(process.env.USD_ADAPTER_MODE);
    const provider = adapter.provider;
    const existing = await this.prisma.deposit.findUnique({
      where: {
        provider_providerRef: { provider, providerRef: input.providerRef },
      },
    });
    const dedupe = resourceDedupeStatus(existing);
    if (dedupe.duplicate && existing) {
      return {
        deposit: this.serializeDeposit(existing),
        duplicate: true,
      };
    }

    await this.ledger.ensureSystemAccounts();
    const userAccount = await this.ledger.requireUserLiability(input.userId, "USD");
    const clearing = await this.ledger.requireSystemAccount("house:clearing:USD");
    const lines = buildUsdDepositLegs({
      clearingAccountId: clearing.id,
      userLiabilityAccountId: userAccount.id,
      amountMinor,
    });

    const deposit = await this.prisma.deposit.create({
      data: {
        userId: input.userId,
        assetCode: "USD",
        amountMinor,
        status: "PENDING",
        provider,
        providerRef: input.providerRef,
        countryCode: user.countryCode,
        rawPayload: {
          simulated: source === "simulate",
          rail: "usd",
          ...(input.rawPayload ?? {}),
        },
      },
    });

    const journal = await this.ledger.postJournal({
      idempotencyKey: `deposit:${provider}:${input.providerRef}`,
      memo: "USD receive inbound",
      referenceType: "deposit",
      referenceId: deposit.id,
      actorId: input.userId,
      lines,
      walletDeltas: [
        { userId: input.userId, assetCode: "USD", deltaAvailable: amountMinor },
      ],
    });

    const credited = await this.prisma.deposit.update({
      where: { id: deposit.id },
      data: { status: "CREDITED", journalEntryId: journal.id },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "usd.inbound.credited",
      entityType: "deposit",
      entityId: credited.id,
      metadata: { amountMinor: amountMinor.toString(), providerRef: input.providerRef },
    });

    return { deposit: this.serializeDeposit(credited), duplicate: false };
  }

  private serializeAccount(a: {
    id: string;
    accountNumber: string;
    routingNumber: string;
    bankName: string;
    accountName: string;
    swiftCode: string | null;
    provider: string;
    active: boolean;
  }) {
    return {
      id: a.id,
      accountNumber: a.accountNumber,
      routingNumber: a.routingNumber,
      bankName: a.bankName,
      accountName: a.accountName,
      swiftCode: a.swiftCode,
      provider: a.provider,
      currency: "USD" as const,
      active: a.active,
    };
  }

  private serializeDeposit(d: {
    id: string;
    amountMinor: bigint;
    status: string;
    assetCode: string;
    providerRef: string;
  }) {
    return {
      id: d.id,
      amountMinor: d.amountMinor.toString(),
      status: d.status,
      assetCode: d.assetCode,
      providerRef: d.providerRef,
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
