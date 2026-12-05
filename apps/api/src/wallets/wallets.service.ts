import { Injectable, NotFoundException } from "@nestjs/common";
import { HOME_FIAT, fromMinorUnits, type LaunchCountry } from "@bitajo/shared";
import {
  createCustodianAdapter,
  createFiatAdapter,
} from "@bitajo/partners";
import { PrismaService } from "../prisma/prisma.service";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";

@Injectable()
export class WalletsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly flags: FeatureFlagsService,
  ) {}

  async listBalances(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    const wallets = await this.prisma.wallet.findMany({ where: { userId } });
    const homeFiat = HOME_FIAT[user.countryCode as LaunchCountry];
    return {
      countryCode: user.countryCode,
      homeFiat,
      balances: wallets.map((w) => ({
        assetCode: w.assetCode,
        availableMinor: w.availableMinor.toString(),
        heldMinor: w.heldMinor.toString(),
        available: fromMinorUnits(w.availableMinor, w.assetCode),
        isHomeFiat: w.assetCode === homeFiat,
      })),
    };
  }

  async ensureVirtualAccount(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    const country = user.countryCode as LaunchCountry;
    const homeFiat = HOME_FIAT[country];
    await this.flags.assertEnabled(
      country === "NG" ? "deposits.ngn" : "deposits.ghs",
      country,
    );

    const existing = await this.prisma.virtualAccount.findFirst({
      where: { userId, countryCode: country, active: true },
    });
    if (existing) return existing;

    const adapter = createFiatAdapter(country, process.env.FIAT_ADAPTER_MODE ?? "mock");
    const va = await adapter.createVirtualAccount({
      userId,
      countryCode: country,
      assetCode: homeFiat,
      accountName: `Bitajo/${user.email}`,
    });

    return this.prisma.virtualAccount.create({
      data: {
        userId,
        countryCode: country,
        assetCode: homeFiat,
        provider: va.provider,
        accountNumber: va.accountNumber,
        bankName: va.bankName,
        accountName: va.accountName,
      },
    });
  }

  async ensureCryptoAddress(userId: string, assetCode: "BTC" | "USDT" | "USDC", network: string) {
    await this.flags.assertEnabled("crypto.deposit");
    const existing = await this.prisma.cryptoAddress.findFirst({
      where: { userId, assetCode, network },
    });
    if (existing) return existing;

    const custodian = createCustodianAdapter(process.env.CUSTODIAN_ADAPTER_MODE ?? "mock");
    const addr = await custodian.createDepositAddress({ userId, assetCode, network });
    return this.prisma.cryptoAddress.create({
      data: {
        userId,
        assetCode,
        network: addr.network,
        address: addr.address,
        memo: addr.memo,
        provider: addr.provider,
      },
    });
  }
}
