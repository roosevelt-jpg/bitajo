import { Body, Controller, Post } from "@nestjs/common";
import { IsIn, IsString, MinLength } from "class-validator";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import { buildTravelRuleMessage } from "../domain/travel-rule";

class TravelRuleDto {
  @IsString()
  @MinLength(4)
  transferId!: string;

  @IsIn(["BTC", "ETH", "USDT", "USDC"])
  assetCode!: "BTC" | "ETH" | "USDT" | "USDC";

  @IsString()
  amountMinor!: string;

  @IsString()
  amountUsdMinor!: string;

  @IsString()
  originatorName!: string;

  @IsString()
  originatorAccountRef!: string;

  @IsString()
  beneficiaryName!: string;

  @IsString()
  beneficiaryAccountRef!: string;
}

@Controller("travel-rule")
export class TravelRuleController {
  constructor(private readonly flags: FeatureFlagsService) {}

  @Post("evaluate")
  async evaluate(@Body() body: TravelRuleDto) {
    const enabled = await this.flags.isEnabled("travel.rule");
    const message = buildTravelRuleMessage(
      {
        transferId: body.transferId,
        assetCode: body.assetCode,
        amountMinor: BigInt(body.amountMinor),
        amountUsdMinor: BigInt(body.amountUsdMinor),
        originator: {
          name: body.originatorName,
          accountRef: body.originatorAccountRef,
        },
        beneficiary: {
          name: body.beneficiaryName,
          accountRef: body.beneficiaryAccountRef,
        },
      },
      enabled,
    );
    return { enabled, message };
  }
}
