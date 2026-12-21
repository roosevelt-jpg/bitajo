import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from "@nestjs/common";
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";
import { OpsService } from "./ops.service";
import { OpsAuthGuard } from "./ops-auth.guard";
import { RequireOpsRoles } from "./ops-roles.decorator";
import type { OpsRequestUser } from "./ops-auth.guard";
import { Public } from "../auth/decorators/public.decorator";

class SetFlagDto {
  @IsString()
  key!: string;

  @IsBoolean()
  enabled!: boolean;
}

class SetStaffRoleDto {
  @IsOptional()
  @IsString()
  userId?: string;

  /** Lookup by email when userId is omitted (bootstrap from ops key). */
  @IsOptional()
  @IsString()
  email?: string;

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

class CardFreezeDto {
  @IsBoolean()
  freeze!: boolean;
}

class TicketUpdateDto {
  @IsOptional()
  @IsIn(["OPEN", "PENDING", "RESOLVED", "CLOSED"])
  status?: "OPEN" | "PENDING" | "RESOLVED" | "CLOSED";

  @IsOptional()
  @IsString()
  reply?: string;
}

class BroadcastDto {
  @IsString()
  title!: string;

  @IsString()
  message!: string;

  @IsString()
  audience!: string;

  @IsArray()
  @IsString({ each: true })
  channels!: string[];

  @IsString()
  sendAt!: string;
}

class BillsCategoryDto {
  @IsString()
  category!: string;

  @IsString()
  primary!: string;

  @IsString()
  fallback!: string;

  @IsString()
  commission!: string;

  @IsBoolean()
  enabled!: boolean;
}

class BillsRoutingDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BillsCategoryDto)
  categories!: BillsCategoryDto[];
}

class SaveRatesDto {
  @IsOptional()
  @IsNumber()
  usdNgnBase?: number;

  @IsOptional()
  @IsNumber()
  btcUsd?: number;

  @IsOptional()
  @IsNumber()
  usdtUsd?: number;

  @IsOptional()
  crypto?: Array<{
    asset: string;
    marketUsd: number;
    buySpreadPct: number;
    sellSpreadPct: number;
    live: boolean;
  }>;

  @IsOptional()
  fx?: Array<{
    pair: string;
    buy: number;
    sell: number;
    buySpreadPct?: number;
    sellSpreadPct?: number;
    maxSpreadPct?: number;
  }>;

  @IsOptional()
  giftCards?: Array<{
    card: string;
    country: string;
    type: string;
    rateNgnPerUsd: number;
    active: boolean;
  }>;

  @IsOptional()
  giftCardMargins?: {
    sellMarkupPct?: number;
    sellFixedFeeMinor?: number;
    buyMarkupPct?: number;
  };

  @IsOptional()
  fees?: {
    ngnWithdrawalMinor?: number;
    freeWithdrawalsPerMonth?: number;
    usdDepositFeePct?: number;
    cardCreationUsdMinor?: number;
    cardMonthlyUsdMinor?: number;
    cardFundingPct?: number;
    convertFeeBps?: number;
    billFeePct?: number;
  };
}

class SavePromosDto {
  @IsOptional()
  referral?: {
    referrerRewardUsdMinor?: number;
    newUserRewardUsdMinor?: number;
    qualifyingTradeUsdMinor?: number;
    live?: boolean;
  };

  @IsOptional()
  codes?: Array<{
    code: string;
    offer: string;
    used: number;
    cap: number;
    endsAt: string;
    status: "Live" | "Scheduled" | "Ended";
  }>;
}

class PlatformSettingsDto {
  @IsOptional()
  @IsBoolean()
  syncFlags?: boolean;

  platform!: {
    switches: {
      cryptoBuySell: boolean;
      nairaWithdrawals: boolean;
      giftCardTrades: boolean;
      virtualCards: boolean;
      newSignups: boolean;
      maintenanceMode: boolean;
    };
    limitsNgn: Array<{
      tier: string;
      dailyMinor: number | null;
      monthlyMinor: number | null;
    }>;
    assets: string[];
    security: {
      requireStaff2fa: boolean;
      officeIpAllowList: boolean;
      twoPersonAboveMinor: number;
      sessionTimeoutMinutes: number;
    };
  };
}

/** Ops staff key (x-ops-key) is the auth gate — JWT is optional for key-based staff. */
@Public()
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
      email: body.email,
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

  @Post("users/:userId/phone")
  @RequireOpsRoles("ADMIN")
  changePhone(
    @Param("userId") userId: string,
    @Body() body: { newPhone: string; note: string },
    @Req() req: { user?: OpsRequestUser },
  ) {
    return this.ops.changeUserPhone({
      actorId: req.user?.userId ?? "ops",
      userId,
      newPhone: body.newPhone,
      note: body.note,
    });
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

  @Post("rates")
  @RequireOpsRoles("ADMIN")
  saveRates(@Body() body: SaveRatesDto, @Req() req: { user?: OpsRequestUser }) {
    return this.ops.saveRates({
      ...body,
      actorId: req.user?.userId ?? `ops:${req.user?.opsRole ?? "unknown"}`,
    });
  }

  @Get("cards")
  @RequireOpsRoles("VIEWER")
  cards(@Query("status") status?: string, @Query("limit") limit?: string) {
    return this.ops.listCards({
      status,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Post("cards/:cardId/freeze")
  @RequireOpsRoles("ANALYST")
  freezeCard(
    @Param("cardId") cardId: string,
    @Body() body: CardFreezeDto,
    @Req() req: { user?: OpsRequestUser },
  ) {
    return this.ops.freezeCard({
      cardId,
      freeze: body.freeze,
      actorId: req.user?.userId ?? `ops:${req.user?.opsRole ?? "unknown"}`,
    });
  }

  @Get("bills")
  @RequireOpsRoles("VIEWER")
  bills() {
    return this.ops.billsAdmin();
  }

  @Post("bills/routing")
  @RequireOpsRoles("ADMIN")
  billsRouting(@Body() body: BillsRoutingDto, @Req() req: { user?: OpsRequestUser }) {
    return this.ops.saveBillsRouting({
      categories: body.categories,
      actorId: req.user?.userId ?? `ops:${req.user?.opsRole ?? "unknown"}`,
    });
  }

  @Get("promotions")
  @RequireOpsRoles("VIEWER")
  promotions() {
    return this.ops.promotions();
  }

  @Post("promotions")
  @RequireOpsRoles("ADMIN")
  savePromotions(@Body() body: SavePromosDto, @Req() req: { user?: OpsRequestUser }) {
    return this.ops.savePromotions({
      referral: body.referral as
        | {
            referrerRewardUsdMinor: number;
            newUserRewardUsdMinor: number;
            qualifyingTradeUsdMinor: number;
            live: boolean;
          }
        | undefined,
      codes: body.codes,
      actorId: req.user?.userId ?? `ops:${req.user?.opsRole ?? "unknown"}`,
    });
  }

  @Post("promotions/broadcast")
  @RequireOpsRoles("ADMIN")
  broadcast(@Body() body: BroadcastDto, @Req() req: { user?: OpsRequestUser }) {
    return this.ops.scheduleBroadcast({
      ...body,
      actorId: req.user?.userId ?? `ops:${req.user?.opsRole ?? "unknown"}`,
    });
  }

  @Get("reports")
  @RequireOpsRoles("VIEWER")
  reports() {
    return this.ops.reportsSnapshot();
  }

  @Post("tickets/:ticketId")
  @RequireOpsRoles("ANALYST")
  updateTicket(
    @Param("ticketId") ticketId: string,
    @Body() body: TicketUpdateDto,
    @Req() req: { user?: OpsRequestUser },
  ) {
    return this.ops.updateTicket({
      ticketId,
      status: body.status,
      reply: body.reply,
      actorId: req.user?.userId ?? `ops:${req.user?.opsRole ?? "unknown"}`,
    });
  }

  @Get("platform")
  @RequireOpsRoles("VIEWER")
  platform() {
    return this.ops.platformSettings();
  }

  @Post("platform")
  @RequireOpsRoles("ADMIN")
  savePlatform(@Body() body: PlatformSettingsDto, @Req() req: { user?: OpsRequestUser }) {
    return this.ops.savePlatformSettings({
      platform: {
        ...body.platform,
        updatedAt: new Date().toISOString(),
      },
      syncFlags: body.syncFlags,
      actorId: req.user?.userId ?? `ops:${req.user?.opsRole ?? "unknown"}`,
    });
  }
}
