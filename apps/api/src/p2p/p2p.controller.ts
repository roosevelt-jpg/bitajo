import { Body, Controller, Get, Param, Post, Query } from "@nestjs/common";
import { IsOptional, IsString, MinLength } from "class-validator";
import { P2pService } from "./p2p.service";

class CreateOfferDto {
  @IsString()
  userId!: string;

  @IsString()
  sellAsset!: string;

  @IsString()
  sellAmountMinor!: string;

  @IsString()
  wantAsset!: string;

  @IsString()
  wantAmountMinor!: string;

  @IsOptional()
  @IsString()
  note?: string;

  @IsString()
  @MinLength(4)
  pin!: string;

  @IsString()
  @MinLength(8)
  idempotencyKey!: string;
}

class OfferActionDto {
  @IsString()
  userId!: string;

  @IsString()
  offerId!: string;

  @IsString()
  @MinLength(4)
  pin!: string;
}

class TakeOfferDto {
  @IsString()
  userId!: string;

  @IsString()
  offerId!: string;

  @IsString()
  @MinLength(4)
  pin!: string;

  @IsString()
  @MinLength(8)
  idempotencyKey!: string;
}

@Controller("p2p")
export class P2pController {
  constructor(private readonly p2p: P2pService) {}

  @Get("offers")
  listOpen(@Query("userId") userId?: string) {
    return this.p2p.listOpen(userId);
  }

  @Get("offers/mine/:userId")
  listMine(@Param("userId") userId: string) {
    return this.p2p.listMine(userId);
  }

  @Post("offers")
  create(@Body() body: CreateOfferDto) {
    return this.p2p.createOffer(body);
  }

  @Post("offers/cancel")
  cancel(@Body() body: OfferActionDto) {
    return this.p2p.cancelOffer(body);
  }

  @Post("offers/take")
  take(@Body() body: TakeOfferDto) {
    return this.p2p.takeOffer(body);
  }
}
