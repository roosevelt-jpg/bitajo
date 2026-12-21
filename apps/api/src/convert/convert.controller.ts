import { Body, Controller, Get, Post } from "@nestjs/common";
import { IsIn, IsOptional, IsString, Length } from "class-validator";
import { ConvertService } from "./convert.service";

class QuoteDto {
  @IsString()
  userId!: string;

  @IsString()
  pair!: string;

  @IsIn(["buy", "sell"])
  side!: "buy" | "sell";

  @IsString()
  fromAmountMinor!: string;
}

class AcceptQuoteDto {
  @IsString()
  userId!: string;

  @IsString()
  quoteId!: string;

  /** Required for NGN↔GHS fiat FX accepts */
  @IsOptional()
  @IsString()
  @Length(6, 6)
  pin?: string;
}

@Controller("convert")
export class ConvertController {
  constructor(private readonly convert: ConvertService) {}

  @Get("fx-rates")
  fxRates() {
    return this.convert.listUsdRates();
  }

  @Post("quote")
  quote(@Body() body: QuoteDto) {
    return this.convert.createQuote(body);
  }

  @Post("accept")
  accept(@Body() body: AcceptQuoteDto) {
    return this.convert.acceptQuote(body);
  }
}
