import { Body, Controller, Get, Header, Param, Post } from "@nestjs/common";
import { IsIn, IsOptional, IsString, MinLength } from "class-validator";
import { CheckoutService } from "./checkout.service";
import { Public } from "../auth/decorators/public.decorator";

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

  /** Public read for embeddable widget (no auth — session id is the capability). */
  @Public()
  @Get("sessions/:sessionId")
  get(@Param("sessionId") sessionId: string) {
    return this.checkout.getSession(sessionId);
  }

  @Public()
  @Get("embed.js")
  @Header("Content-Type", "application/javascript; charset=utf-8")
  @Header("Cache-Control", "public, max-age=300")
  embedScript() {
    return this.checkout.embedScript();
  }

  @Post("pay")
  pay(@Body() body: PayCheckoutDto) {
    return this.checkout.pay(body);
  }
}
