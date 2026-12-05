import { BadRequestException, Injectable } from "@nestjs/common";
import { createHmac } from "node:crypto";
import {
  CONVERT_PAIRS,
  QUOTE_TTL_SECONDS,
  type AssetCode,
  type ConvertPair,
} from "@bitajo/shared";
import { PrismaService } from "../prisma/prisma.service";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";

/** RFQ convert stub — signed quotes with TTL; execution wires to ledger later. */
@Injectable()
export class ConvertService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly flags: FeatureFlagsService,
  ) {}

  private mockRate(pair: ConvertPair): bigint {
    const table: Record<ConvertPair, bigint> = {
      "BTC/NGN": 165_000_000_00000000n,
      "USDT/NGN": 1_650_00000000n,
      "USDC/NGN": 1_650_00000000n,
      "BTC/GHS": 16_500_000_00000000n,
      "USDT/GHS": 16_00000000n,
      "USDC/GHS": 16_00000000n,
    };
    return table[pair];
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
    const pair = input.pair as ConvertPair;
    const [base, quote] = pair.split("/") as [AssetCode, AssetCode];
    const flagKey =
      quote === "NGN" ? "convert.crypto_ngn" : "convert.crypto_ghs";
    await this.flags.assertEnabled(flagKey);

    const fromAmountMinor = BigInt(input.fromAmountMinor);
    const rateScaled = this.mockRate(pair);
    const toAmountMinor =
      input.side === "buy"
        ? (fromAmountMinor * 100_000_000n) / rateScaled
        : (fromAmountMinor * rateScaled) / 100_000_000n;

    const expiresAt = new Date(Date.now() + QUOTE_TTL_SECONDS * 1000);
    const payload = `${input.userId}|${pair}|${input.side}|${fromAmountMinor}|${toAmountMinor}|${expiresAt.toISOString()}`;
    const signature = createHmac(
      "sha256",
      process.env.JWT_ACCESS_SECRET ?? "dev-quote-secret",
    )
      .update(payload)
      .digest("hex");

    const fromAsset = input.side === "buy" ? quote : base;
    const toAsset = input.side === "buy" ? base : quote;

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
      ...quoteRow,
      fromAmountMinor: quoteRow.fromAmountMinor.toString(),
      toAmountMinor: quoteRow.toAmountMinor.toString(),
      rateScaled: quoteRow.rateScaled.toString(),
      feeMinor: quoteRow.feeMinor.toString(),
      ttlSeconds: QUOTE_TTL_SECONDS,
      note: "Stub quote — accept/execute posts ledger legs in rails phase",
    };
  }
}
