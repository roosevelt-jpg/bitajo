import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { IsOptional, IsString, MinLength } from "class-validator";
import { ReferralsService } from "./referrals.service";

class UserIdDto {
  @IsString()
  userId!: string;
}

class ApplyDto {
  @IsString()
  refereeUserId!: string;

  @IsString()
  @MinLength(4)
  code!: string;
}

class QualifyDto {
  @IsString()
  refereeUserId!: string;

  @IsOptional()
  @IsString()
  idempotencyKey?: string;
}

@Controller("referrals")
export class ReferralsController {
  constructor(private readonly referrals: ReferralsService) {}

  @Post("code")
  ensureCode(@Body() body: UserIdDto) {
    return this.referrals.ensureCode(body.userId);
  }

  @Post("apply")
  apply(@Body() body: ApplyDto) {
    return this.referrals.applyCode(body);
  }

  @Post("qualify")
  qualify(@Body() body: QualifyDto) {
    return this.referrals.qualifyAndPay(body);
  }

  @Get("summary/:userId")
  summary(@Param("userId") userId: string) {
    return this.referrals.summary(userId);
  }
}
