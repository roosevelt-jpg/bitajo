import { Body, Controller, Get, Post, Query, Req, UseGuards } from "@nestjs/common";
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
}
