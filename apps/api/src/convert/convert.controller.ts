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

@Controller("convert")
export class ConvertController {
  constructor(private readonly convert: ConvertService) {}

  @Post("quote")
  quote(@Body() body: QuoteDto) {
    return this.convert.createQuote(body);
  }
}
