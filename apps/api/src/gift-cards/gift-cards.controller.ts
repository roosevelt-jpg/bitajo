import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { IsOptional, IsString, MinLength } from "class-validator";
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

class BuyStubDto {
  @IsString()
  userId!: string;

  @IsString()
  brand!: string;

  @IsString()
  faceValueMinor!: string;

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

  @Post("buy")
  buy(@Body() body: BuyStubDto) {
    return this.giftCards.buyStub(body);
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
