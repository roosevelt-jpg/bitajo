import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
} from "@nestjs/common";
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MinLength,
} from "class-validator";
import { LifestyleService } from "./lifestyle.service";

class CreateRequestDto {
  @IsString()
  userId!: string;

  @IsOptional()
  @IsString()
  toHandle?: string;

  @IsOptional()
  @IsArray()
  splitHandles?: string[];

  @IsString()
  assetCode!: string;

  @IsString()
  amountMinor!: string;

  @IsOptional()
  @IsString()
  note?: string;
}

class PayRequestDto {
  @IsString()
  userId!: string;

  @IsString()
  requestId!: string;

  @IsString()
  @MinLength(4)
  pin!: string;

  @IsString()
  @MinLength(8)
  idempotencyKey!: string;
}

class RequestActionDto {
  @IsString()
  userId!: string;

  @IsString()
  requestId!: string;
}

class CreateRecurringDto {
  @IsString()
  userId!: string;

  @IsString()
  toHandle!: string;

  @IsString()
  assetCode!: string;

  @IsString()
  amountMinor!: string;

  @IsIn(["daily", "weekly", "monthly"])
  interval!: "daily" | "weekly" | "monthly";

  @IsOptional()
  @IsString()
  memo?: string;
}

class RecurringActionDto {
  @IsString()
  userId!: string;

  @IsString()
  id!: string;

  @IsOptional()
  @IsIn(["ACTIVE", "PAUSED", "CANCELLED"])
  status?: "ACTIVE" | "PAUSED" | "CANCELLED";
}

class RunRecurringDto {
  @IsString()
  userId!: string;

  @IsString()
  id!: string;

  @IsString()
  @MinLength(4)
  pin!: string;

  @IsString()
  @MinLength(8)
  idempotencyKey!: string;
}

class CreateSubscriptionDto {
  @IsString()
  userId!: string;

  @IsString()
  merchantName!: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsString()
  assetCode!: string;

  @IsString()
  amountMinor!: string;

  @IsIn(["daily", "weekly", "monthly"])
  interval!: "daily" | "weekly" | "monthly";

  @IsOptional()
  @IsBoolean()
  autoPay?: boolean;

  @IsOptional()
  @IsString()
  note?: string;
}

class SubscriptionActionDto {
  @IsString()
  userId!: string;

  @IsString()
  id!: string;

  @IsIn(["ACTIVE", "PAUSED", "CANCELLED"])
  status!: "ACTIVE" | "PAUSED" | "CANCELLED";
}

@Controller("lifestyle")
export class LifestyleController {
  constructor(private readonly lifestyle: LifestyleService) {}

  @Post("requests")
  createRequest(@Body() body: CreateRequestDto) {
    return this.lifestyle.createMoneyRequest(body);
  }

  @Get("requests/:userId")
  listRequests(@Param("userId") userId: string) {
    return this.lifestyle.listMoneyRequests(userId);
  }

  @Post("requests/cancel")
  cancelRequest(@Body() body: RequestActionDto) {
    return this.lifestyle.cancelMoneyRequest(body.userId, body.requestId);
  }

  @Post("requests/pay")
  payRequest(@Body() body: PayRequestDto) {
    return this.lifestyle.payMoneyRequest(body);
  }

  @Post("recurring")
  createRecurring(@Body() body: CreateRecurringDto) {
    return this.lifestyle.createRecurring(body);
  }

  @Get("recurring/:userId")
  listRecurring(@Param("userId") userId: string) {
    return this.lifestyle.listRecurring(userId);
  }

  @Post("recurring/status")
  recurringStatus(@Body() body: RecurringActionDto) {
    if (!body.status) throw new BadRequestException("status required");
    return this.lifestyle.setRecurringStatus(body.userId, body.id, body.status);
  }

  @Post("recurring/run")
  runRecurring(@Body() body: RunRecurringDto) {
    return this.lifestyle.runRecurring(body);
  }

  @Post("subscriptions")
  createSubscription(@Body() body: CreateSubscriptionDto) {
    return this.lifestyle.createSubscription(body);
  }

  @Get("subscriptions/:userId")
  listSubscriptions(@Param("userId") userId: string) {
    return this.lifestyle.listSubscriptions(userId);
  }

  @Post("subscriptions/status")
  subscriptionStatus(@Body() body: SubscriptionActionDto) {
    return this.lifestyle.setSubscriptionStatus(body.userId, body.id, body.status);
  }
}
