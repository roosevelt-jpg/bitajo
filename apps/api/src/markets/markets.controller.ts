import { Controller, Get } from "@nestjs/common";
import { Public } from "../auth/decorators/public.decorator";
import { MarketsService } from "./markets.service";

@Public()
@Controller("markets")
export class MarketsController {
  constructor(private readonly markets: MarketsService) {}

  /** Public price board for mobile Markets + marketing (live mid-market). */
  @Get("rates")
  rates() {
    return this.markets.ratesSnapshot();
  }
}
