import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { createHmac } from "node:crypto";
import {
  ALL_CONVERT_PAIRS,
  CORRIDOR_FLAG,
  HOME_FIAT,
  QUOTE_TTL_SECONDS,
  expansionCountryForFiat,
  isCryptoConvertPair,
  isExpansionConvertPair,
  isFiatFxPair,
  isFxQuotedPair,
  isUsdLocalPair,
  usdLocalHomeFiat,
  type AssetCode,
  type ExpansionFiatAsset,
  type LaunchCountry,
} from "@bitajo/shared";
import {
  createCryptoQuoteAdapter,
  createFxRateAdapter,
  type CryptoQuotePair,
  type FxPair,
} from "@bitajo/partners";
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
import {
  applyRateSpread,
  convertFeeBps,
  cryptoSpreadForAsset,
  fxSpreadForPair,
} from "../ops/ops-config-store";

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

  private async resolveRate(pair: string): Promise<{
    rateScaled: bigint;
    provider: string;
  }> {
    if (isFxQuotedPair(pair)) {
      try {
        const fx = createFxRateAdapter(process.env.FX_ADAPTER_MODE);
        const quote = await fx.getRate(pair as FxPair);
        return { rateScaled: quote.rateScaled, provider: quote.provider };
      } catch {
        throw new ServiceUnavailableException("FX quote unavailable");
      }
    }
    try {
      const quotes = createCryptoQuoteAdapter(process.env.CRYPTO_QUOTE_ADAPTER_MODE);
      const quote = await quotes.getRate(pair as CryptoQuotePair);
      return { rateScaled: quote.rateScaled, provider: quote.provider };
    } catch (err) {
      throw new ServiceUnavailableException(
        err instanceof Error ? err.message : "Crypto quote unavailable",
      );
    }
  }

  async createQuote(input: {
    userId: string;
    pair: string;
    side: "buy" | "sell";
    fromAmountMinor: string;
  }) {
    if (!(ALL_CONVERT_PAIRS as readonly string[]).includes(input.pair)) {
      throw new BadRequestException("Unsupported pair");
    }
    const user = await this.prisma.user.findUnique({
      where: { id: input.userId },
    });
    if (!user) throw new NotFoundException("User not found");
    assertKycAtLeast(user.kycTier, "L1", "convert", user.staffRole);

    const pair = input.pair;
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
      await this.wallets.ensureCryptoLiability(input.userId, base);
    } else if (isExpansionConvertPair(pair)) {
      const expansionFiat = quoteAsset as ExpansionFiatAsset;
      const expansionCountry = expansionCountryForFiat(expansionFiat);
      await this.flags.assertEnabled(CORRIDOR_FLAG[expansionCountry]);
      await this.wallets.ensureCryptoLiability(input.userId, base);
      await this.wallets.ensureAssetLiability(input.userId, expansionFiat, user.email);
    } else if (isUsdLocalPair(pair)) {
      const local = usdLocalHomeFiat(pair);
      if (!local || local !== homeFiat) {
        throw new BadRequestException(
          `USD convert pair must use home fiat ${homeFiat} for this user`,
        );
      }
      await this.flags.assertEnabled("convert.usd_local", country);
      await this.wallets.ensureAssetLiability(input.userId, "USD", user.email);
      await this.wallets.ensureAssetLiability(input.userId, local, user.email);
    }

    const fromAmountMinor = BigInt(input.fromAmountMinor);
    if (fromAmountMinor <= 0n) throw new BadRequestException("Invalid amount");

    const quoted = await this.resolveRate(pair);
    const spreadPct = isFxQuotedPair(pair)
      ? fxSpreadForPair(pair, input.side)
      : cryptoSpreadForAsset(pair.split("/")[0] ?? "", input.side);
    const rateScaled = applyRateSpread(quoted.rateScaled, spreadPct, input.side);
    const provider = quoted.provider;
    const toAmountMinor =
      input.side === "buy"
        ? (fromAmountMinor * 100_000_000n) / rateScaled
        : (fromAmountMinor * rateScaled) / 100_000_000n;

    if (toAmountMinor <= 0n) {
      throw new BadRequestException("Amount too small for quote");
    }

    const fromAsset = input.side === "buy" ? quoteAsset : base;
    const toAsset = input.side === "buy" ? base : quoteAsset;

    // Same-currency moves are free; cross-currency convert attracts a platform fee.
    const feeBps = convertFeeBps();
    const feeMinor =
      fromAsset === toAsset
        ? 0n
        : (toAmountMinor * BigInt(feeBps)) / 10000n;
    const netToAmountMinor = toAmountMinor - feeMinor;
    if (netToAmountMinor <= 0n) {
      throw new BadRequestException("Amount too small after convert fee");
    }

    const expiresAt = new Date(Date.now() + QUOTE_TTL_SECONDS * 1000);
    const payload = `${input.userId}|${pair}|${input.side}|${fromAmountMinor}|${netToAmountMinor}|${feeMinor}|${expiresAt.toISOString()}`;
    const signature = createHmac(
      "sha256",
      process.env.JWT_ACCESS_SECRET ?? "dev-quote-secret",
    )
      .update(payload)
      .digest("hex");

    const quoteRow = await this.prisma.quote.create({
      data: {
        userId: input.userId,
        pair,
        side: input.side,
        fromAsset,
        toAsset,
        fromAmountMinor,
        toAmountMinor: netToAmountMinor,
        rateScaled,
        feeMinor,
        expiresAt,
        signature,
      },
    });

    return {
      ...this.serializeQuote(quoteRow),
      rateProvider: provider,
      requiresPin: isFxQuotedPair(pair),
      feeBps: fromAsset === toAsset ? 0 : feeBps,
      grossToAmountMinor: toAmountMinor.toString(),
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

    const fiatFx = isFxQuotedPair(quote.pair);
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

    const quoteUser = await this.prisma.user.findUniqueOrThrow({
      where: { id: input.userId },
    });
    await this.wallets.ensureAssetLiability(
      input.userId,
      quote.fromAsset,
      quoteUser.email,
    );
    await this.wallets.ensureAssetLiability(
      input.userId,
      quote.toAsset,
      quoteUser.email,
    );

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
    const feeAcct =
      quote.feeMinor > 0n
        ? await this.ledger.requireSystemAccount(`house:fees:${quote.toAsset}`)
        : null;

    // Gross receive = net (stored) + fee so house inventory balances before fee skim.
    const grossTo = quote.toAmountMinor + quote.feeMinor;
    const lines = buildConvertLegs({
      side: quote.side as "buy" | "sell",
      fromAmountMinor: quote.fromAmountMinor,
      toAmountMinor: grossTo,
      fromAsset: quote.fromAsset,
      toAsset: quote.toAsset,
      userFromAccountId: userFrom.id,
      userToAccountId: userTo.id,
      houseFromAccountId: houseFrom.id,
      houseToAccountId: houseTo.id,
      feeMinor: quote.feeMinor,
      feeRevenueAccountId: feeAcct?.id,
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
        subject: "Sawa convert confirmation",
        html: this.notify.brandedShell({
          headline: "Convert completed",
          bodyHtml: `<p>${summary}</p><p><b>When:</b> ${new Date().toLocaleString()}</p>`,
          ctaLabel: "Open wallet",
          ctaHref: "https://sawamoney.com/home",
        }),
      });
    }

    return this.serializeQuote(accepted);
  }

  async listUsdRates() {
    try {
      const fx = createFxRateAdapter(process.env.FX_ADAPTER_MODE);
      const table = await fx.getUsdRates();
      return {
        source: "live" as const,
        base: "USD" as const,
        asOf: table.asOf,
        rates: table.rates,
      };
    } catch {
      throw new ServiceUnavailableException("Live rates are unavailable right now.");
    }
  }

  private houseAccountCode(asset: AssetCode): string {
    if (
      asset === "NGN" ||
      asset === "GHS" ||
      asset === "KES" ||
      asset === "ZAR" ||
      asset === "UGX" ||
      asset === "RWF"
    ) {
      return `house:clearing:${asset}`;
    }
    if (asset === "USD") {
      return `house:clearing:USD`;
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
      requiresPin: isFxQuotedPair(quote.pair),
    };
  }
}
