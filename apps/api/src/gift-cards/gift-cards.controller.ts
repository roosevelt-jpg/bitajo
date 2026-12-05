import { Body, Controller, Get, Param, Post, Query } from "@nestjs/common";
import {
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from "class-validator";
import { Type } from "class-transformer";
import { GiftCardsService } from "./gift-cards.service";

class SellDto {
  @IsString()
  userId!: string;

  @IsString()
  brand!: string;

  @IsString()
  faceValueMinor!: string;

  @IsString()
  @MinLength(4)
  codeOrImageRef!: string;

  @IsString()
  @MinLength(8)
  idempotencyKey!: string;
}

class BuyDto {
  @IsString()
  userId!: string;

  @IsOptional()
  @IsString()
  productId?: string;

  @IsOptional()
  @IsString()
  brand?: string;

  @IsOptional()
  @IsString()
  faceValueMinor?: string;

  @IsOptional()
  @IsString()
  unitPrice?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity?: number;

  @IsOptional()
  @IsEmail()
  recipientEmail?: string;

  @IsString()
  @MinLength(8)
  idempotencyKey!: string;
}

class OrderIdDto {
  @IsString()
  orderId!: string;

  @IsOptional()
  @IsString()
  actorId?: string;
}

@Controller("gift-cards")
export class GiftCardsController {
  constructor(private readonly giftCards: GiftCardsService) {}

  @Post("sell")
  sell(@Body() body: SellDto) {
    return this.giftCards.submitSell(body);
  }

  @Get("catalog/:userId")
  catalog(
    @Param("userId") userId: string,
    @Query("countryCode") countryCode?: string,
    @Query("productName") productName?: string,
  ) {
    return this.giftCards.listCatalog(userId, { countryCode, productName });
  }

  @Post("buy")
  buy(@Body() body: BuyDto) {
    return this.giftCards.buy(body);
  }

  @Get("orders/:userId")
  orders(@Param("userId") userId: string) {
    return this.giftCards.listOrders(userId);
  }

  @Get("fraud-queue")
  fraudQueue() {
    return this.giftCards.listFraudQueue();
  }

  @Post("fraud-queue/approve")
  approve(@Body() body: OrderIdDto) {
    return this.giftCards.approveFromFraudQueue(body.orderId, body.actorId);
  }

  @Post("fraud-queue/reject")
  reject(@Body() body: OrderIdDto) {
    return this.giftCards.rejectFromFraudQueue(body.orderId, body.actorId);
  }
}
