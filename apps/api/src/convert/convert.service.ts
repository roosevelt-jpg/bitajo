import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { createHmac } from "node:crypto";
import {
  CONVERT_PAIRS,
  HOME_FIAT,
  QUOTE_TTL_SECONDS,
  isCryptoConvertPair,
  isFiatFxPair,
  type AssetCode,
  type ConvertPair,
  type FiatFxPair,
  type LaunchCountry,
} from "@bitajo/shared";
import { createFxRateAdapter } from "@bitajo/partners";
import { PrismaService } from "../prisma/prisma.service";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import { LedgerService } from "../ledger/ledger.service";
import {
  assertQuoteNotExpired,
  buildConvertLegs,
  isQuoteExpired,
} from "../domain/money-rails";
import { AuditService } from "../common/audit/audit.service";
import { NotifyService } from "../common/notify/notify.service";
import { assertKycAtLeast } from "../common/kyc-gate";
import { PinService } from "../auth/pin.service";
import { WalletsService } from "../wallets/wallets.service";

@Injectable()
export class ConvertService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly flags: FeatureFlagsService,
    private readonly ledger: LedgerService,
    private readonly audit: AuditService,
    private readonly notify: NotifyService,
    private readonly pin: PinService,
    private readonly wallets: WalletsService,
  ) {}

  static isExpired(expiresAt: Date, now = new Date()) {
    return isQuoteExpired(expiresAt, now);
  }

  private mockCryptoRate(pair: ConvertPair): bigint {
    const table: Record<string, bigint> = {
      "BTC/NGN": 165_000_000_00000000n,
      "USDT/NGN": 1_650_00000000n,
      "USDC/NGN": 1_650_00000000n,
      "BTC/GHS": 16_500_000_00000000n,
      "USDT/GHS": 16_00000000n,
      "USDC/GHS": 16_00000000n,
    };
    const rate = table[pair];
    if (!rate) throw new BadRequestException(`No mock rate for ${pair}`);
    return rate;
  }

  private async resolveRate(pair: ConvertPair): Promise<{
    rateScaled: bigint;
    provider: string;
  }> {
    if (isFiatFxPair(pair)) {
      const fx = createFxRateAdapter(process.env.FX_ADAPTER_MODE);
      const quote = await fx.getRate(pair as FiatFxPair);
      return { rateScaled: quote.rateScaled, provider: quote.provider };
    }
    return { rateScaled: this.mockCryptoRate(pair), provider: "mock-crypto" };
  }

  async createQuote(input: {
    userId: string;
    pair: string;
    side: "buy" | "sell";
    fromAmountMinor: string;
  }) {
    if (!(CONVERT_PAIRS as readonly string[]).includes(input.pair)) {
      throw new BadRequestException("Unsupported pair");
    }
    const user = await this.prisma.user.findUnique({
      where: { id: input.userId },
    });
    if (!user) throw new NotFoundException("User not found");
    assertKycAtLeast(user.kycTier, "L1", "convert");

    const pair = input.pair as ConvertPair;
    const [base, quoteAsset] = pair.split("/") as [AssetCode, AssetCode];
    const country = user.countryCode as LaunchCountry;
    const homeFiat = HOME_FIAT[country];

    if (isFiatFxPair(pair)) {
      await this.flags.assertEnabled("convert.ngn_ghs", country);
      if (!user.crossHoldEnabled) {
        throw new BadRequestException(
          "Enable cross-hold before converting NGN↔GHS",
        );
      }
      // Both legs are launch fiat — must be allowed to hold each side.
      await this.wallets.assertMayHoldFiat(input.userId, base as "NGN" | "GHS");
      await this.wallets.assertMayHoldFiat(
        input.userId,
        quoteAsset as "NGN" | "GHS",
      );
    } else if (isCryptoConvertPair(pair)) {
      if (quoteAsset !== homeFiat) {
        throw new BadRequestException(
          `Crypto convert pair must use home fiat ${homeFiat} for this user`,
        );
      }
      const flagKey =
        quoteAsset === "NGN" ? "convert.crypto_ngn" : "convert.crypto_ghs";
      await this.flags.assertEnabled(flagKey, country);
    }

    const fromAmountMinor = BigInt(input.fromAmountMinor);
    if (fromAmountMinor <= 0n) throw new BadRequestException("Invalid amount");

    const { rateScaled, provider } = await this.resolveRate(pair);
    const toAmountMinor =
      input.side === "buy"
        ? (fromAmountMinor * 100_000_000n) / rateScaled
        : (fromAmountMinor * rateScaled) / 100_000_000n;

    if (toAmountMinor <= 0n) {
      throw new BadRequestException("Amount too small for quote");
    }

    const expiresAt = new Date(Date.now() + QUOTE_TTL_SECONDS * 1000);
    const payload = `${input.userId}|${pair}|${input.side}|${fromAmountMinor}|${toAmountMinor}|${expiresAt.toISOString()}`;
    const signature = createHmac(
      "sha256",
      process.env.JWT_ACCESS_SECRET ?? "dev-quote-secret",
    )
      .update(payload)
      .digest("hex");

    const fromAsset = input.side === "buy" ? quoteAsset : base;
    const toAsset = input.side === "buy" ? base : quoteAsset;

    const quoteRow = await this.prisma.quote.create({
      data: {
        userId: input.userId,
        pair,
        side: input.side,
        fromAsset,
        toAsset,
        fromAmountMinor,
        toAmountMinor,
        rateScaled,
        feeMinor: 0n,
        expiresAt,
        signature,
      },
    });

    return {
      ...this.serializeQuote(quoteRow),
      rateProvider: provider,
      requiresPin: isFiatFxPair(pair),
    };
  }

  async acceptQuote(input: {
    quoteId: string;
    userId: string;
    pin?: string;
  }) {
    const quote = await this.prisma.quote.findUnique({
      where: { id: input.quoteId },
    });
    if (!quote || quote.userId !== input.userId) {
      throw new NotFoundException("Quote not found");
    }
    if (quote.status === "ACCEPTED") {
      return this.serializeQuote(quote);
    }
    if (quote.status !== "OPEN") {
      throw new BadRequestException(`Quote status is ${quote.status}`);
    }

    const fiatFx = isFiatFxPair(quote.pair);
    if (fiatFx) {
      await this.pin.assertPin(input.userId, input.pin);
    }

    try {
      assertQuoteNotExpired(quote.expiresAt);
    } catch (err) {
      await this.prisma.quote.update({
        where: { id: quote.id },
        data: { status: "EXPIRED" },
      });
      throw err;
    }

    const fromWallet = await this.prisma.wallet.findUnique({
      where: {
        userId_assetCode: {
          userId: input.userId,
          assetCode: quote.fromAsset,
        },
      },
    });
    if (!fromWallet || fromWallet.availableMinor < quote.fromAmountMinor) {
      throw new BadRequestException("Insufficient balance for convert");
    }

    await this.ledger.ensureSystemAccounts();
    const userFrom = await this.ledger.requireUserLiability(
      input.userId,
      quote.fromAsset,
    );
    const userTo = await this.ledger.requireUserLiability(
      input.userId,
      quote.toAsset,
    );

    const houseFromCode = this.houseAccountCode(quote.fromAsset);
    const houseToCode = this.houseAccountCode(quote.toAsset);
    const houseFrom = await this.ledger.requireSystemAccount(houseFromCode);
    const houseTo = await this.ledger.requireSystemAccount(houseToCode);

    const lines = buildConvertLegs({
      side: quote.side as "buy" | "sell",
      fromAmountMinor: quote.fromAmountMinor,
      toAmountMinor: quote.toAmountMinor,
      fromAsset: quote.fromAsset,
      toAsset: quote.toAsset,
      userFromAccountId: userFrom.id,
      userToAccountId: userTo.id,
      houseFromAccountId: houseFrom.id,
      houseToAccountId: houseTo.id,
    });

    const journal = await this.ledger.postJournal({
      idempotencyKey: `convert:${quote.id}`,
      memo: `Convert ${quote.pair} ${quote.side}`,
      referenceType: "quote",
      referenceId: quote.id,
      actorId: input.userId,
      lines,
      walletDeltas: [
        {
          userId: input.userId,
          assetCode: quote.fromAsset,
          deltaAvailable: -quote.fromAmountMinor,
        },
        {
          userId: input.userId,
          assetCode: quote.toAsset,
          deltaAvailable: quote.toAmountMinor,
        },
      ],
    });

    const accepted = await this.prisma.quote.update({
      where: { id: quote.id },
      data: { status: "ACCEPTED", journalEntryId: journal.id },
    });

    await this.audit.record({
      actorId: input.userId,
      action: fiatFx ? "convert.fiat_fx.accepted" : "convert.accepted",
      entityType: "quote",
      entityId: accepted.id,
      metadata: {
        pair: accepted.pair,
        fromAmountMinor: accepted.fromAmountMinor.toString(),
        toAmountMinor: accepted.toAmountMinor.toString(),
      },
    });

    const user = await this.prisma.user.findUnique({
      where: { id: input.userId },
      select: { email: true },
    });
    if (user?.email) {
      const summary = `Converted ${accepted.fromAsset} → ${accepted.toAsset} (${accepted.pair}).`;
      await this.notify.sendActivity({
        to: user.email,
        kind: "convert",
        subject: "BITAJO convert confirmation",
        html: this.notify.brandedShell({
          headline: "Convert completed",
          bodyHtml: `<p>${summary}</p><p><b>When:</b> ${new Date().toLocaleString()}</p>`,
          ctaLabel: "Open wallet",
          ctaHref: "https://bitajo.com/home",
        }),
      });
    }

    return this.serializeQuote(accepted);
  }

  private houseAccountCode(asset: AssetCode): string {
    if (asset === "NGN" || asset === "GHS" || asset === "USD") {
      return `house:clearing:${asset === "USD" ? "NGN" : asset}`;
    }
    return `house:inventory:${asset}`;
  }

  private serializeQuote(quote: {
    id: string;
    userId: string;
    pair: string;
    side: string;
    fromAsset: AssetCode;
    toAsset: AssetCode;
    fromAmountMinor: bigint;
    toAmountMinor: bigint;
    rateScaled: bigint;
    feeMinor: bigint;
    status: string;
    expiresAt: Date;
    signature: string;
    journalEntryId: string | null;
    createdAt: Date;
  }) {
    return {
      id: quote.id,
      userId: quote.userId,
      pair: quote.pair,
      side: quote.side,
      fromAsset: quote.fromAsset,
      toAsset: quote.toAsset,
      fromAmountMinor: quote.fromAmountMinor.toString(),
      toAmountMinor: quote.toAmountMinor.toString(),
      rateScaled: quote.rateScaled.toString(),
      feeMinor: quote.feeMinor.toString(),
      status: quote.status,
      expiresAt: quote.expiresAt,
      signature: quote.signature,
      journalEntryId: quote.journalEntryId,
      createdAt: quote.createdAt,
      ttlSeconds: QUOTE_TTL_SECONDS,
      expired: isQuoteExpired(quote.expiresAt),
      requiresPin: isFiatFxPair(quote.pair),
    };
  }
}
