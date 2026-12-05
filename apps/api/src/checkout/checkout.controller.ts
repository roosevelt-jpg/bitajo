import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { IsIn, IsOptional, IsString, MinLength } from "class-validator";
import { CheckoutService } from "./checkout.service";

class CreateCheckoutDto {
  @IsString()
  merchantUserId!: string;

  @IsOptional()
  @IsString()
  organizationId?: string;

  @IsIn(["NGN", "GHS", "USD", "USDT", "USDC"])
  assetCode!: "NGN" | "GHS" | "USD" | "USDT" | "USDC";

  @IsString()
  amountMinor!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  successUrl?: string;

  @IsOptional()
  @IsString()
  cancelUrl?: string;

  @IsString()
  @MinLength(8)
  idempotencyKey!: string;
}

class PayCheckoutDto {
  @IsString()
  sessionId!: string;

  @IsString()
  payerUserId!: string;
}

@Controller("checkout")
export class CheckoutController {
  constructor(private readonly checkout: CheckoutService) {}

  @Post("sessions")
  create(@Body() body: CreateCheckoutDto) {
    return this.checkout.createSession(body);
  }

  @Get("sessions/:sessionId")
  get(@Param("sessionId") sessionId: string) {
    return this.checkout.getSession(sessionId);
  }

  @Post("pay")
  pay(@Body() body: PayCheckoutDto) {
    return this.checkout.pay(body);
  }
}
