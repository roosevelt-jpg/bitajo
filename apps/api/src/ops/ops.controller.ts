import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from "@nestjs/common";
import { IsBoolean, IsIn, IsOptional, IsString } from "class-validator";
import { OpsService } from "./ops.service";
import { OpsAuthGuard } from "./ops-auth.guard";
import { RequireOpsRoles } from "./ops-roles.decorator";
import type { OpsRequestUser } from "./ops-auth.guard";

class SetFlagDto {
  @IsString()
  key!: string;

  @IsBoolean()
  enabled!: boolean;
}

class SetStaffRoleDto {
  @IsString()
  userId!: string;

  /** VIEWER | ANALYST | ADMIN | NONE (clears staff role) */
  @IsIn(["VIEWER", "ANALYST", "ADMIN", "NONE"])
  role!: "VIEWER" | "ANALYST" | "ADMIN" | "NONE";
}

class ClearScreeningDto {
  @IsString()
  hitId!: string;

  @IsOptional()
  @IsString()
  note?: string;
}

class KycReviewDto {
  @IsIn(["APPROVE", "REJECT"])
  decision!: "APPROVE" | "REJECT";

  @IsOptional()
  @IsString()
  note?: string;
}

class WithdrawalReviewDto {
  @IsIn(["payout", "crypto"])
  kind!: "payout" | "crypto";

  @IsIn(["APPROVE", "REJECT"])
  decision!: "APPROVE" | "REJECT";
}

@UseGuards(OpsAuthGuard)
@Controller("ops")
export class OpsController {
  constructor(private readonly ops: OpsService) {}

  @Get("me")
  @RequireOpsRoles("VIEWER")
  me(@Req() req: { user?: OpsRequestUser }) {
    return {
      role: req.user?.opsRole ?? null,
      via: req.user?.opsAuthVia ?? null,
      userId: req.user?.userId ?? null,
    };
  }

  @Get("dashboard")
  @RequireOpsRoles("VIEWER")
  dashboard() {
    return this.ops.dashboard();
  }

  @Get("flags")
  @RequireOpsRoles("VIEWER")
  flags() {
    return this.ops.listFlags();
  }

  @Post("flags")
  @RequireOpsRoles("ADMIN")
  setFlag(@Body() body: SetFlagDto) {
    return this.ops.setFlag(body);
  }

  @Get("gift-card-fraud-queue")
  @RequireOpsRoles("VIEWER")
  fraudQueue() {
    return this.ops.giftCardFraudQueue();
  }

  @Get("audit")
  @RequireOpsRoles("VIEWER")
  audit(@Query("limit") limit?: string) {
    return this.ops.recentAudit(limit ? Number(limit) : 50);
  }

  @Get("screening-hits")
  @RequireOpsRoles("VIEWER")
  screeningHits(@Query("limit") limit?: string) {
    return this.ops.listScreeningHits(limit ? Number(limit) : 50);
  }

  @Post("screening-hits/clear")
  @RequireOpsRoles("ANALYST")
  clearScreening(
    @Body() body: ClearScreeningDto,
    @Req() req: { user?: OpsRequestUser },
  ) {
    return this.ops.clearScreeningHit({
      hitId: body.hitId,
      clearedBy: req.user?.userId ?? `ops:${req.user?.opsRole ?? "unknown"}`,
      note: body.note,
    });
  }

  @Post("staff/role")
  @RequireOpsRoles("ADMIN")
  setStaffRole(@Body() body: SetStaffRoleDto) {
    return this.ops.setStaffRole({
      userId: body.userId,
      role: body.role === "NONE" ? null : body.role,
    });
  }

  @Get("users")
  @RequireOpsRoles("VIEWER")
  users(
    @Query("q") q?: string,
    @Query("tier") tier?: string,
    @Query("limit") limit?: string,
  ) {
    return this.ops.listUsers({
      q,
      tier,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get("users/:userId")
  @RequireOpsRoles("VIEWER")
  user(@Param("userId") userId: string) {
    return this.ops.getUser(userId);
  }

  @Get("kyc/queue")
  @RequireOpsRoles("VIEWER")
  kycQueue(@Query("status") status?: string, @Query("limit") limit?: string) {
    return this.ops.listKycQueue({
      status,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get("kyc/cases/:caseId")
  @RequireOpsRoles("VIEWER")
  kycCase(@Param("caseId") caseId: string) {
    return this.ops.getKycCase(caseId);
  }

  @Post("kyc/cases/:caseId/review")
  @RequireOpsRoles("ANALYST")
  kycReview(
    @Param("caseId") caseId: string,
    @Body() body: KycReviewDto,
    @Req() req: { user?: OpsRequestUser },
  ) {
    return this.ops.reviewKyc({
      caseId,
      decision: body.decision,
      note: body.note,
      reviewerId: req.user?.userId ?? `ops:${req.user?.opsRole ?? "unknown"}`,
    });
  }

  @Get("transactions")
  @RequireOpsRoles("VIEWER")
  transactions(
    @Query("q") q?: string,
    @Query("product") product?: string,
    @Query("status") status?: string,
    @Query("limit") limit?: string,
  ) {
    return this.ops.listTransactions({
      q,
      product,
      status,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get("withdrawals")
  @RequireOpsRoles("VIEWER")
  withdrawals(@Query("limit") limit?: string) {
    return this.ops.listWithdrawals({
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Post("withdrawals/:id/review")
  @RequireOpsRoles("ANALYST")
  withdrawalReview(
    @Param("id") id: string,
    @Body() body: WithdrawalReviewDto,
    @Req() req: { user?: OpsRequestUser },
  ) {
    return this.ops.reviewWithdrawal({
      id,
      kind: body.kind,
      decision: body.decision,
      reviewerId: req.user?.userId ?? `ops:${req.user?.opsRole ?? "unknown"}`,
    });
  }

  @Get("treasury")
  @RequireOpsRoles("VIEWER")
  treasury() {
    return this.ops.treasury();
  }

  @Get("tickets")
  @RequireOpsRoles("VIEWER")
  tickets(@Query("status") status?: string, @Query("limit") limit?: string) {
    return this.ops.listTickets({
      status,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get("rates")
  @RequireOpsRoles("VIEWER")
  rates() {
    return this.ops.ratesSnapshot();
  }

  @Get("staff")
  @RequireOpsRoles("VIEWER")
  staff() {
    return this.ops.listStaff();
  }
}
