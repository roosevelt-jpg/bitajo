import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { IsIn, IsOptional, IsString, MinLength } from "class-validator";
import { SavingsService } from "./savings.service";

class CreatePlanDto {
  @IsString()
  userId!: string;

  @IsIn(["USD", "BTC"])
  assetCode!: "USD" | "BTC";

  @IsString()
  amountMinor!: string;

  @IsIn(["daily", "weekly", "monthly"])
  interval!: "daily" | "weekly" | "monthly";

  @IsOptional()
  @IsString()
  label?: string;

  @IsOptional()
  @IsString()
  goalTargetMinor?: string;
}

class PlanActionDto {
  @IsString()
  userId!: string;

  @IsString()
  planId!: string;
}

class RunDto {
  @IsString()
  userId!: string;

  @IsString()
  planId!: string;

  @IsString()
  @MinLength(8)
  idempotencyKey!: string;
}

class UnlockDto {
  @IsString()
  userId!: string;

  @IsIn(["USD", "BTC"])
  assetCode!: "USD" | "BTC";

  @IsString()
  amountMinor!: string;

  @IsString()
  @MinLength(8)
  idempotencyKey!: string;
}

@Controller("savings")
export class SavingsController {
  constructor(private readonly savings: SavingsService) {}

  @Post("plans")
  create(@Body() body: CreatePlanDto) {
    return this.savings.createPlan(body);
  }

  @Get("plans/:userId")
  list(@Param("userId") userId: string) {
    return this.savings.listPlans(userId);
  }

  @Post("plans/pause")
  pause(@Body() body: PlanActionDto) {
    return this.savings.pausePlan(body.userId, body.planId);
  }

  @Post("plans/resume")
  resume(@Body() body: PlanActionDto) {
    return this.savings.resumePlan(body.userId, body.planId);
  }

  @Post("run")
  run(@Body() body: RunDto) {
    return this.savings.runDue(body);
  }

  /** Manual scheduler kick (also runs on interval via SavingsScheduler). */
  @Post("run-all-due")
  runAllDue() {
    return this.savings.runAllDue();
  }

  @Post("unlock")
  unlock(@Body() body: UnlockDto) {
    return this.savings.unlock(body);
  }

  @Get("executions/:userId/:planId")
  executions(@Param("userId") userId: string, @Param("planId") planId: string) {
    return this.savings.listExecutions(userId, planId);
  }
}
