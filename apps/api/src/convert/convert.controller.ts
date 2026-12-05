import { Body, Controller, Post } from "@nestjs/common";
import { IsIn, IsString } from "class-validator";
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
}

@Controller("convert")
export class ConvertController {
  constructor(private readonly convert: ConvertService) {}

  @Post("quote")
  quote(@Body() body: QuoteDto) {
    return this.convert.createQuote(body);
  }

  @Post("accept")
  accept(@Body() body: AcceptQuoteDto) {
    return this.convert.acceptQuote(body);
  }
}
