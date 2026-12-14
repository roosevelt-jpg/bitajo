import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { IsString, MinLength } from "class-validator";
import { UsdService } from "./usd.service";

class UserIdDto {
  @IsString()
  userId!: string;
}

class SimulateUsdDto {
  @IsString()
  userId!: string;

  @IsString()
  amountMinor!: string;

  @IsString()
  @MinLength(4)
  providerRef!: string;
}

@Controller("usd")
export class UsdController {
  constructor(private readonly usd: UsdService) {}

  @Post("receive-account")
  ensure(@Body() body: UserIdDto) {
    return this.usd.ensureReceiveAccount(body.userId);
  }

  @Get("receive-account/:userId")
  get(@Param("userId") userId: string) {
    return this.usd.getReceiveAccount(userId);
  }

  /** Dev/mock — simulate inbound USD ACH/wire credit */
  @Post("simulate-inbound")
  simulate(@Body() body: SimulateUsdDto) {
    return this.usd.creditInbound({ ...body, source: "simulate" });
  }
}
