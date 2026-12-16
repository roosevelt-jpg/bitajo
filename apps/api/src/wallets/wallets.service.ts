import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  FOREIGN_FIAT,
  HOME_FIAT,
  fromMinorUnits,
  type LaunchCountry,
} from "@bitajo/shared";
import {
  createCustodianAdapter,
  createFiatAdapter,
} from "@bitajo/partners";
import { PrismaService } from "../prisma/prisma.service";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import { AuditService } from "../common/audit/audit.service";
import { assertKycAtLeast } from "../common/kyc-gate";

@Injectable()
export class WalletsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly flags: FeatureFlagsService,
    private readonly audit: AuditService,
  ) {}

  async listBalances(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    await this.ensureCryptoLiability(userId, "ETH", user.email);
    // Lazily assign on-chain deposit addresses for realtime cross-border funding.
    const chain = await this.ensureAllCryptoAddresses(userId).catch(() => ({
      items: [] as Array<{
        assetCode: string;
        network: string;
        address: string;
        memo: string | null;
      }>,
    }));
    const wallets = await this.prisma.wallet.findMany({ where: { userId } });
    const country = user.countryCode as LaunchCountry;
    const homeFiat = HOME_FIAT[country];
    const foreignFiat = FOREIGN_FIAT[country];
    return {
      countryCode: user.countryCode,
      homeFiat,
      foreignFiat,
      crossHoldEnabled: user.crossHoldEnabled,
      chainAddresses: chain.items,
      balances: wallets.map((w) => ({
        assetCode: w.assetCode,
        availableMinor: w.availableMinor.toString(),
        heldMinor: w.heldMinor.toString(),
        available: fromMinorUnits(w.availableMinor, w.assetCode),
        isHomeFiat: w.assetCode === homeFiat,
        isForeignFiat: w.assetCode === foreignFiat,
      })),
    };
  }

  /** Issue BTC/ETH/USDT/USDC deposit addresses for the user (idempotent). */
  async ensureAllCryptoAddresses(userId: string) {
    await this.requireUser(userId);
    const assets = [
      { assetCode: "BTC" as const, network: "bitcoin" },
      { assetCode: "ETH" as const, network: "ethereum" },
      { assetCode: "USDT" as const, network: "ethereum" },
      { assetCode: "USDC" as const, network: "ethereum" },
    ];
    const items = [];
    for (const a of assets) {
      try {
        const row = await this.ensureCryptoAddress(userId, a.assetCode, a.network);
        items.push({
          assetCode: row.assetCode,
          network: row.network,
          address: row.address,
          memo: row.memo,
          provider: row.provider,
        });
      } catch {
        /* flag off or custodian unavailable — skip asset */
      }
    }
    return { items };
  }

  async listCryptoAddresses(userId: string) {
    await this.requireUser(userId);
    const ensured = await this.ensureAllCryptoAddresses(userId);
    return ensured;
  }

  private async requireUser(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    return user;
  }

  /**
   * Opt into dual NGN+GHS liability. Country KYC/geo unchanged —
   * VA deposits and local bank payouts stay home-currency only.
   */
  async enableCrossHold(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    assertKycAtLeast(user.kycTier, "L1", "cross-hold", user.staffRole);
    const country = user.countryCode as LaunchCountry;
    await this.flags.assertEnabled("wallets.cross_hold", country);

    if (user.crossHoldEnabled) {
      await this.ensureForeignFiatLiability(userId, country, user.email);
      return this.listBalances(userId);
    }

    await this.ensureForeignFiatLiability(userId, country, user.email);
    await this.prisma.user.update({
      where: { id: userId },
      data: { crossHoldEnabled: true },
    });

    await this.audit.record({
      actorId: userId,
      action: "wallets.cross_hold.enabled",
      entityType: "user",
      entityId: userId,
      metadata: {
        countryCode: country,
        foreignFiat: FOREIGN_FIAT[country],
      },
    });

    return this.listBalances(userId);
  }

  private async ensureForeignFiatLiability(
    userId: string,
    country: LaunchCountry,
    email: string,
  ) {
    const foreignFiat = FOREIGN_FIAT[country];
    const wallet = await this.prisma.wallet.findUnique({
      where: { userId_assetCode: { userId, assetCode: foreignFiat } },
    });
    if (!wallet) {
      await this.prisma.wallet.create({
        data: { userId, assetCode: foreignFiat },
      });
    }

    const code = `user:${email.toLowerCase()}:${foreignFiat}`;
    const existing = await this.prisma.ledgerAccount.findUnique({
      where: { code },
    });
    if (!existing) {
      await this.prisma.ledgerAccount.create({
        data: {
          userId,
          code,
          name: `User ${foreignFiat} liability`,
          assetCode: foreignFiat,
          accountType: "USER_LIABILITY",
        },
      });
    }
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

    const adapter = createFiatAdapter(country, process.env.FIAT_ADAPTER_MODE);
    const va = await adapter.createVirtualAccount({
      userId,
      countryCode: country,
      assetCode: homeFiat,
      accountName: `Sawa/${user.email}`,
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

  async ensureAssetLiability(userId: string, assetCode: string, email?: string) {
    const user =
      email != null
        ? { email }
        : await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    const wallet = await this.prisma.wallet.findUnique({
      where: { userId_assetCode: { userId, assetCode: assetCode as never } },
    });
    if (!wallet) {
      await this.prisma.wallet.create({
        data: { userId, assetCode: assetCode as never },
      });
    }
    const code = `user:${user.email.toLowerCase()}:${assetCode}`;
    const existing = await this.prisma.ledgerAccount.findUnique({ where: { code } });
    if (!existing) {
      await this.prisma.ledgerAccount.create({
        data: {
          userId,
          code,
          name: `User ${assetCode} liability`,
          assetCode: assetCode as never,
          accountType: "USER_LIABILITY",
        },
      });
    }
  }

  async ensureCryptoLiability(userId: string, assetCode: string, email?: string) {
    return this.ensureAssetLiability(userId, assetCode, email);
  }

  async ensureCryptoAddress(
    userId: string,
    assetCode: "BTC" | "ETH" | "USDT" | "USDC",
    network: string,
  ) {
    await this.flags.assertEnabled("crypto.deposit");
    const existing = await this.prisma.cryptoAddress.findFirst({
      where: { userId, assetCode, network },
    });
    if (existing) return existing;

    const custodian = createCustodianAdapter(process.env.CUSTODIAN_ADAPTER_MODE);
    const addr = await custodian.createDepositAddress({
      userId,
      assetCode,
      network,
    });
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

  /** Internal: assert user may hold a given fiat (home always; foreign if cross-hold). */
  async assertMayHoldFiat(userId: string, assetCode: "NGN" | "GHS") {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    const country = user.countryCode as LaunchCountry;
    const homeFiat = HOME_FIAT[country];
    if (assetCode === homeFiat) return user;
    if (!user.crossHoldEnabled || assetCode !== FOREIGN_FIAT[country]) {
      throw new BadRequestException(
        `Enable cross-hold to use ${assetCode} (home fiat is ${homeFiat})`,
      );
    }
    return user;
  }
}
