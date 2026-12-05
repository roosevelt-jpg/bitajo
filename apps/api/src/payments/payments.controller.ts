import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { IsIn, IsOptional, IsString, MinLength } from "class-validator";
import { PaymentsService } from "./payments.service";

class NameEnquiryDto {
  @IsString()
  userId!: string;

  @IsString()
  bankCode!: string;

  @IsString()
  accountNumber!: string;
}

class PayoutDto {
  @IsString()
  userId!: string;

  @IsString()
  amountMinor!: string;

  @IsString()
  bankCode!: string;

  @IsString()
  accountNumber!: string;

  @IsString()
  @MinLength(8)
  idempotencyKey!: string;
}

class CryptoAddressDto {
  @IsString()
  userId!: string;

  @IsIn(["BTC", "USDT", "USDC"])
  assetCode!: "BTC" | "USDT" | "USDC";

  @IsOptional()
  @IsString()
  network?: string;
}

class SimulateDepositDto {
  @IsString()
  userId!: string;

  @IsString()
  amountMinor!: string;

  @IsString()
  providerRef!: string;
}

@Controller("payments")
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post("name-enquiry")
  nameEnquiry(@Body() body: NameEnquiryDto) {
    return this.payments.nameEnquiry(body);
  }

  @Post("payout")
  payout(@Body() body: PayoutDto) {
    return this.payments.initiatePayout(body);
  }

  @Post("crypto-address")
  cryptoAddress(@Body() body: CryptoAddressDto) {
    return this.payments.issueCryptoAddress(body);
  }

  /** Dev/mock helper — credits home fiat as if VA webhook fired */
  @Post("simulate-fiat-deposit")
  simulateDeposit(@Body() body: SimulateDepositDto) {
    return this.payments.simulateFiatDeposit(body);
  }

  @Get("history/:userId")
  history(@Param("userId") userId: string) {
    return this.payments.listHistory(userId);
  }
}
