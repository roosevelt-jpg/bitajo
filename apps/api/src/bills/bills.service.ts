import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { createBillerAdapter } from "@bitajo/partners";
import { HOME_FIAT, type LaunchCountry } from "@bitajo/shared";
import { PrismaService } from "../prisma/prisma.service";
import { LedgerService } from "../ledger/ledger.service";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import { AuditService } from "../common/audit/audit.service";
import {
  buildBillPaymentLegs,
  resourceDedupeStatus,
} from "../domain/money-rails";
import { assertKycAtLeast } from "../common/kyc-gate";
import { billFeeMinor } from "../ops/ops-config-store";

@Injectable()
export class BillsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly flags: FeatureFlagsService,
    private readonly audit: AuditService,
  ) {}

  async catalog(userId: string) {
    const user = await this.requireUser(userId);
    const country = user.countryCode as LaunchCountry;
    await this.flags.assertEnabled(
      country === "NG" ? "bills.ng" : "bills.gh",
      country,
    );
    const adapter = createBillerAdapter(process.env.BILLER_ADAPTER_MODE);
    const billers = await adapter.listBillers(country);
    return {
      countryCode: country,
      homeFiat: HOME_FIAT[country],
      billers: billers.map((b) => ({
        billerId: b.billerId,
        name: b.name,
        category: b.category,
        assetCode: b.assetCode,
        minAmountMinor: b.minAmountMinor.toString(),
        maxAmountMinor: b.maxAmountMinor.toString(),
      })),
    };
  }

  async pay(input: {
    userId: string;
    billerId: string;
    customerRef: string;
    amountMinor: string;
    idempotencyKey: string;
  }) {
    const user = await this.requireUser(input.userId);
    const country = user.countryCode as LaunchCountry;
    assertKycAtLeast(user.kycTier, "L1", "bill payment", user.staffRole);
    const assetCode = HOME_FIAT[country];
    await this.flags.assertEnabled(
      country === "NG" ? "bills.ng" : "bills.gh",
      country,
    );

    const amountMinor = BigInt(input.amountMinor);
    if (amountMinor <= 0n) throw new BadRequestException("Invalid amount");

    const existing = await this.prisma.billPayment.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    });
    const dedupe = resourceDedupeStatus(existing);
    if (dedupe.duplicate && existing) {
      return { payment: this.serialize(existing), duplicate: true };
    }

    const adapter = createBillerAdapter(process.env.BILLER_ADAPTER_MODE);
    const catalog = await adapter.listBillers(country);
    const biller = catalog.find((b) => b.billerId === input.billerId);
    if (!biller) throw new BadRequestException("Unknown biller for your country");

    const wallet = await this.prisma.wallet.findUnique({
      where: { userId_assetCode: { userId: input.userId, assetCode } },
    });
    const feeMinor = billFeeMinor(amountMinor);
    if (!wallet || wallet.availableMinor < amountMinor + feeMinor) {
      throw new BadRequestException("Insufficient balance");
    }
    await this.ledger.ensureSystemAccounts();
    const userAccount = await this.ledger.requireUserLiability(input.userId, assetCode);
    const clearing = await this.ledger.requireSystemAccount(`house:clearing:${assetCode}`);
    const fees = await this.ledger.requireSystemAccount(`house:fees:${assetCode}`);
    const lines = buildBillPaymentLegs({
      clearingAccountId: clearing.id,
      userLiabilityAccountId: userAccount.id,
      feeRevenueAccountId: fees.id,
      amountMinor,
      feeMinor,
      assetCode,
    });

    const payment = await this.prisma.billPayment.create({
      data: {
        userId: input.userId,
        countryCode: country,
        billerId: biller.billerId,
        billerName: biller.name,
        category: biller.category,
        customerRef: input.customerRef,
        assetCode,
        amountMinor,
        status: "PENDING",
        provider: "pending",
        idempotencyKey: input.idempotencyKey,
      },
    });

    const journal = await this.ledger.postJournal({
      idempotencyKey: `bill:${input.idempotencyKey}`,
      memo: `Bill pay ${biller.name}`,
      referenceType: "bill_payment",
      referenceId: payment.id,
      actorId: input.userId,
      lines,
      walletDeltas: [
        { userId: input.userId, assetCode, deltaAvailable: -(amountMinor + feeMinor) },
      ],
    });

    const result = await adapter.payBill({
      idempotencyKey: input.idempotencyKey,
      userId: input.userId,
      countryCode: country,
      billerId: biller.billerId,
      customerRef: input.customerRef,
      amountMinor,
      assetCode,
    });

    const updated = await this.prisma.billPayment.update({
      where: { id: payment.id },
      data: {
        provider: result.provider,
        providerRef: result.providerRef,
        token: result.token,
        status: result.status === "submitted" ? "SUBMITTED" : "FAILED",
        journalEntryId: journal.id,
      },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "bills.pay",
      entityType: "bill_payment",
      entityId: updated.id,
      metadata: {
        billerId: biller.billerId,
        amountMinor: amountMinor.toString(),
        status: updated.status,
      },
    });

    return { payment: this.serialize(updated), duplicate: false };
  }

  async list(userId: string) {
    await this.requireUser(userId);
    const items = await this.prisma.billPayment.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return { items: items.map((p) => this.serialize(p)) };
  }

  private serialize(p: {
    id: string;
    billerId: string;
    billerName: string;
    category: string;
    customerRef: string;
    assetCode: string;
    amountMinor: bigint;
    status: string;
    token: string | null;
    providerRef: string | null;
    idempotencyKey: string;
    createdAt: Date;
  }) {
    return {
      id: p.id,
      billerId: p.billerId,
      billerName: p.billerName,
      category: p.category,
      customerRef: p.customerRef,
      assetCode: p.assetCode,
      amountMinor: p.amountMinor.toString(),
      status: p.status,
      token: p.token,
      providerRef: p.providerRef,
      idempotencyKey: p.idempotencyKey,
      createdAt: p.createdAt,
    };
  }

  private async requireUser(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    return user;
  }
}
