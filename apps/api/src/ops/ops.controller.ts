import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { IsBoolean, IsString } from "class-validator";
import { OpsService } from "./ops.service";
import { OpsAuthGuard } from "./ops-auth.guard";

class SetFlagDto {
  @IsString()
  key!: string;

  @IsBoolean()
  enabled!: boolean;
}

@UseGuards(OpsAuthGuard)
@Controller("ops")
export class OpsController {
  constructor(private readonly ops: OpsService) {}

  @Get("dashboard")
  dashboard() {
    return this.ops.dashboard();
  }

  @Get("flags")
  flags() {
    return this.ops.listFlags();
  }

  @Post("flags")
  setFlag(@Body() body: SetFlagDto) {
    return this.ops.setFlag(body);
  }

  @Get("gift-card-fraud-queue")
  fraudQueue() {
    return this.ops.giftCardFraudQueue();
  }

  @Get("audit")
  audit(@Query("limit") limit?: string) {
    return this.ops.recentAudit(limit ? Number(limit) : 50);
  }
}
