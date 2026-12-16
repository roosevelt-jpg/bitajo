import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { IsIn, IsString } from "class-validator";
import { WalletsService } from "./wallets.service";

class CryptoAddressDto {
  @IsString()
  userId!: string;

  @IsIn(["BTC", "ETH", "USDT", "USDC"])
  assetCode!: "BTC" | "ETH" | "USDT" | "USDC";

  @IsString()
  network!: string;
}

@Controller("wallets")
export class WalletsController {
  constructor(private readonly wallets: WalletsService) {}

  @Get(":userId")
  balances(@Param("userId") userId: string) {
    return this.wallets.listBalances(userId);
  }

  @Post(":userId/virtual-account")
  virtualAccount(@Param("userId") userId: string) {
    return this.wallets.ensureVirtualAccount(userId);
  }

  /** Opt into dual NGN+GHS liability (KYC L1+, feature flag wallets.cross_hold). */
  @Post(":userId/cross-hold")
  enableCrossHold(@Param("userId") userId: string) {
    return this.wallets.enableCrossHold(userId);
  }

  @Post("crypto-address")
  cryptoAddress(@Body() body: CryptoAddressDto) {
    return this.wallets.ensureCryptoAddress(
      body.userId,
      body.assetCode,
      body.network,
    );
  }

  /** Ensure + list on-chain deposit addresses for realtime cross-border funding. */
  @Get(":userId/crypto-addresses")
  cryptoAddresses(@Param("userId") userId: string) {
    return this.wallets.listCryptoAddresses(userId);
  }

  @Post(":userId/crypto-addresses/ensure")
  ensureCryptoAddresses(@Param("userId") userId: string) {
    return this.wallets.ensureAllCryptoAddresses(userId);
  }
}
