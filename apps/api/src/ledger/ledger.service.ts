import { BadRequestException, Injectable } from "@nestjs/common";
import type { AssetCode, LedgerAccountType } from "@bitajo/db";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../common/audit/audit.service";

export interface JournalLineInput {
  ledgerAccountId: string;
  amountMinor: bigint;
  assetCode: AssetCode;
}

/**
 * Sole writer of balances. Double-entry: sum of line amounts must be 0.
 * Amounts are integer minor units. Idempotent via idempotencyKey.
 */
@Injectable()
export class LedgerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Pure validation used by unit tests without DB */
  static assertBalanced(lines: { amountMinor: bigint }[]) {
    if (lines.length < 2) {
      throw new BadRequestException("Journal requires at least 2 lines");
    }
    const sum = lines.reduce((acc, l) => acc + l.amountMinor, 0n);
    if (sum !== 0n) {
      throw new BadRequestException(`Unbalanced journal: sum=${sum.toString()}`);
    }
  }

  async ensureSystemAccounts() {
    const defs: Array<{
      code: string;
      name: string;
      assetCode: AssetCode;
      accountType: LedgerAccountType;
    }> = [
      { code: "house:inventory:BTC", name: "House BTC inventory", assetCode: "BTC", accountType: "HOUSE_INVENTORY" },
      { code: "house:inventory:ETH", name: "House ETH inventory", assetCode: "ETH", accountType: "HOUSE_INVENTORY" },
      { code: "house:inventory:USDT", name: "House USDT inventory", assetCode: "USDT", accountType: "HOUSE_INVENTORY" },
      { code: "house:inventory:USDC", name: "House USDC inventory", assetCode: "USDC", accountType: "HOUSE_INVENTORY" },
      { code: "house:clearing:NGN", name: "NGN clearing", assetCode: "NGN", accountType: "CLEARING" },
      { code: "house:clearing:GHS", name: "GHS clearing", assetCode: "GHS", accountType: "CLEARING" },
      { code: "house:clearing:KES", name: "KES clearing", assetCode: "KES", accountType: "CLEARING" },
      { code: "house:clearing:ZAR", name: "ZAR clearing", assetCode: "ZAR", accountType: "CLEARING" },
      { code: "house:clearing:UGX", name: "UGX clearing", assetCode: "UGX", accountType: "CLEARING" },
      { code: "house:clearing:RWF", name: "RWF clearing", assetCode: "RWF", accountType: "CLEARING" },
      { code: "house:clearing:USD", name: "USD clearing", assetCode: "USD", accountType: "CLEARING" },
      { code: "house:card-clearing:USD", name: "USD card float", assetCode: "USD", accountType: "CLEARING" },
      { code: "house:fees:NGN", name: "NGN fees revenue", assetCode: "NGN", accountType: "FEES_REVENUE" },
      { code: "house:fees:GHS", name: "GHS fees revenue", assetCode: "GHS", accountType: "FEES_REVENUE" },
      { code: "house:fees:KES", name: "KES fees revenue", assetCode: "KES", accountType: "FEES_REVENUE" },
      { code: "house:fees:ZAR", name: "ZAR fees revenue", assetCode: "ZAR", accountType: "FEES_REVENUE" },
      { code: "house:fees:UGX", name: "UGX fees revenue", assetCode: "UGX", accountType: "FEES_REVENUE" },
      { code: "house:fees:RWF", name: "RWF fees revenue", assetCode: "RWF", accountType: "FEES_REVENUE" },
      { code: "house:fees:USD", name: "USD fees revenue", assetCode: "USD", accountType: "FEES_REVENUE" },
      { code: "house:fees:USDT", name: "USDT fees revenue", assetCode: "USDT", accountType: "FEES_REVENUE" },
      { code: "house:fees:USDC", name: "USDC fees revenue", assetCode: "USDC", accountType: "FEES_REVENUE" },
      { code: "house:fees:BTC", name: "BTC fees revenue", assetCode: "BTC", accountType: "FEES_REVENUE" },
      { code: "house:fees:ETH", name: "ETH fees revenue", assetCode: "ETH", accountType: "FEES_REVENUE" },
    ];
    for (const d of defs) {
      await this.prisma.ledgerAccount.upsert({
        where: { code: d.code },
        create: d,
        update: {},
      });
    }
  }

  async postJournal(input: {
    idempotencyKey: string;
    memo?: string;
    referenceType?: string;
    referenceId?: string;
    lines: JournalLineInput[];
    actorId?: string;
    /** Optional wallet balance projection updates */
    walletDeltas?: Array<{
      userId: string;
      assetCode: AssetCode;
      deltaAvailable?: bigint;
      deltaHeld?: bigint;
    }>;
  }) {
    LedgerService.assertBalanced(input.lines);

    const existing = await this.prisma.journalEntry.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      include: { lines: true },
    });
    if (existing) return existing;

    const entry = await this.prisma.$transaction(async (tx) => {
      const created = await tx.journalEntry.create({
        data: {
          idempotencyKey: input.idempotencyKey,
          memo: input.memo,
          referenceType: input.referenceType,
          referenceId: input.referenceId,
          lines: {
            create: input.lines.map((l) => ({
              ledgerAccountId: l.ledgerAccountId,
              amountMinor: l.amountMinor,
              assetCode: l.assetCode,
            })),
          },
        },
        include: { lines: true },
      });

      for (const delta of input.walletDeltas ?? []) {
        const data: { availableMinor?: { increment: bigint }; heldMinor?: { increment: bigint } } =
          {};
        if (delta.deltaAvailable !== undefined && delta.deltaAvailable !== 0n) {
          data.availableMinor = { increment: delta.deltaAvailable };
        }
        if (delta.deltaHeld !== undefined && delta.deltaHeld !== 0n) {
          data.heldMinor = { increment: delta.deltaHeld };
        }
        if (Object.keys(data).length === 0) continue;
        await tx.wallet.update({
          where: {
            userId_assetCode: { userId: delta.userId, assetCode: delta.assetCode },
          },
          data,
        });
      }

      return created;
    });

    await this.audit.record({
      actorId: input.actorId,
      action: "ledger.post",
      entityType: "journal_entry",
      entityId: entry.id,
      metadata: {
        idempotencyKey: input.idempotencyKey,
        lineCount: input.lines.length,
      },
    });

    return entry;
  }

  async getAccountBalance(ledgerAccountId: string): Promise<bigint> {
    const agg = await this.prisma.journalLine.aggregate({
      where: { ledgerAccountId },
      _sum: { amountMinor: true },
    });
    return agg._sum.amountMinor ?? 0n;
  }

  async requireSystemAccount(code: string) {
    const account = await this.prisma.ledgerAccount.findUnique({ where: { code } });
    if (!account) {
      await this.ensureSystemAccounts();
    }
    const again = await this.prisma.ledgerAccount.findUnique({ where: { code } });
    if (!again) throw new BadRequestException(`Missing system account ${code}`);
    return again;
  }

  async requireUserLiability(userId: string, assetCode: AssetCode) {
    const account = await this.prisma.ledgerAccount.findFirst({
      where: { userId, assetCode, accountType: "USER_LIABILITY" },
    });
    if (!account) {
      throw new BadRequestException(
        `Missing user liability account for ${assetCode}`,
      );
    }
    return account;
  }
}
