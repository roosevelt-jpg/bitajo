import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { IsString, MinLength } from "class-validator";
import { BillsService } from "./bills.service";

class PayBillDto {
  @IsString()
  userId!: string;

  @IsString()
  billerId!: string;

  @IsString()
  customerRef!: string;

  @IsString()
  amountMinor!: string;

  @IsString()
  @MinLength(8)
  idempotencyKey!: string;
}

@Controller("bills")
export class BillsController {
  constructor(private readonly bills: BillsService) {}

  @Get("catalog/:userId")
  catalog(@Param("userId") userId: string) {
    return this.bills.catalog(userId);
  }

  @Post("pay")
  pay(@Body() body: PayBillDto) {
    return this.bills.pay(body);
  }

  @Get("history/:userId")
  history(@Param("userId") userId: string) {
    return this.bills.list(userId);
  }
}
