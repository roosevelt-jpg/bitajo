import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { IsIn, IsOptional, IsString, Length, MinLength } from "class-validator";
import { TransfersService } from "./transfers.service";

class LookupDto {
  @IsString()
  handle!: string;
}

class SendDto {
  @IsString()
  userId!: string;

  @IsOptional()
  @IsString()
  toUserId?: string;

  @IsOptional()
  @IsString()
  toHandle?: string;

  @IsIn(["NGN", "GHS", "USD", "USDT", "USDC", "BTC", "ETH"])
  assetCode!: string;

  @IsOptional()
  @IsIn(["NGN", "GHS", "USD", "USDT", "USDC", "BTC", "ETH"])
  toAssetCode?: string;

  @IsString()
  amountMinor!: string;

  @IsOptional()
  @IsString()
  memo?: string;

  @IsString()
  @Length(6, 6)
  pin!: string;

  @IsString()
  @MinLength(8)
  idempotencyKey!: string;

  @IsString()
  @MinLength(16)
  presenceToken!: string;

  @IsOptional()
  @IsString()
  deviceFingerprint?: string;
}

@Controller("transfers")
export class TransfersController {
  constructor(private readonly transfers: TransfersService) {}

  @Post("lookup")
  lookup(@Body() body: LookupDto) {
    return this.transfers.lookup(body.handle);
  }

  @Post("send")
  send(@Body() body: SendDto) {
    return this.transfers.send(body);
  }

  @Get(":userId")
  list(@Param("userId") userId: string) {
    return this.transfers.list(userId);
  }
}
