import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { IsIn, IsString } from "class-validator";
import { WalletsService } from "./wallets.service";

class CryptoAddressDto {
  @IsString()
  userId!: string;

  @IsIn(["BTC", "USDT", "USDC"])
  assetCode!: "BTC" | "USDT" | "USDC";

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

  @Post("crypto-address")
  cryptoAddress(@Body() body: CryptoAddressDto) {
    return this.wallets.ensureCryptoAddress(body.userId, body.assetCode, body.network);
  }
}
