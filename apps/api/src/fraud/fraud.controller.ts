import { Body, Controller, Post } from "@nestjs/common";
import { IsIn, IsOptional, IsString } from "class-validator";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import { scoreFraudStub, type FraudSignal } from "../domain/fraud";
import { incr, observe } from "../common/observability/observability";

class ScoreDto {
  @IsString()
  userId!: string;

  @IsIn(["payout", "giftcard_sell", "card_topup", "checkout", "login", "signup"])
  action!: "payout" | "giftcard_sell" | "card_topup" | "checkout" | "login" | "signup";

  @IsOptional()
  @IsString()
  amountMinor?: string;

  @IsOptional()
  @IsString()
  assetCode?: string;

  @IsOptional()
  @IsString()
  ipCountry?: string;

  @IsOptional()
  @IsString()
  userCountry?: string;
}

@Controller("fraud")
export class FraudController {
  constructor(private readonly flags: FeatureFlagsService) {}

  /** Advanced fraud stub — always callable; disposition soft unless flag on */
  @Post("score")
  async score(@Body() body: ScoreDto) {
    const advanced = await this.flags.isEnabled("fraud.advanced");
    const signals: FraudSignal[] = [];
    const decision = scoreFraudStub(
      {
        userId: body.userId,
        action: body.action,
        amountMinor: body.amountMinor ? BigInt(body.amountMinor) : undefined,
        assetCode: body.assetCode,
        ipCountry: body.ipCountry,
        userCountry: body.userCountry,
        signals,
      },
      advanced,
    );
    incr("fraud.score", { disposition: decision.disposition });
    observe("fraud.score", decision.score, { advanced: String(advanced) });
    return decision;
  }
}
