import { Body, Controller, Get, Headers, Param, Post } from "@nestjs/common";
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MinLength,
} from "class-validator";
import { BusinessService } from "./business.service";
import { Public } from "../auth/decorators/public.decorator";

class CreateOrgDto {
  @IsString()
  userId!: string;

  @IsString()
  name!: string;

  @IsIn(["NG", "GH", "KE", "ZA", "UG", "RW"])
  countryCode!: "NG" | "GH" | "KE" | "ZA" | "UG" | "RW";

  @IsOptional()
  @IsBoolean()
  sandbox?: boolean;
}

class SubmitKybDto {
  @IsString()
  userId!: string;

  @IsString()
  organizationId!: string;

  @IsString()
  companyName!: string;

  @IsString()
  registrationNo!: string;
}

class CreateApiKeyDto {
  @IsString()
  userId!: string;

  @IsString()
  organizationId!: string;

  @IsString()
  name!: string;
}

class RegisterWebhookDto {
  @IsString()
  userId!: string;

  @IsString()
  organizationId!: string;

  @IsString()
  url!: string;

  @IsArray()
  events!: string[];
}

class SandboxPayoutDto {
  @IsString()
  amountMinor!: string;

  @IsString()
  bankCode!: string;

  @IsString()
  accountNumber!: string;

  @IsString()
  accountName!: string;

  @IsString()
  @MinLength(8)
  idempotencyKey!: string;
}

@Controller("business")
export class BusinessController {
  constructor(private readonly business: BusinessService) {}

  @Post("organizations")
  createOrg(@Body() body: CreateOrgDto) {
    return this.business.createOrganization(body);
  }

  @Get("organizations/:userId")
  listOrgs(@Param("userId") userId: string) {
    return this.business.listOrganizations(userId);
  }

  @Post("kyb")
  submitKyb(@Body() body: SubmitKybDto) {
    return this.business.submitKyb(body);
  }

  @Post("api-keys")
  createApiKey(@Body() body: CreateApiKeyDto) {
    return this.business.createApiKey(body);
  }

  @Get("api-keys/:userId/:organizationId")
  listApiKeys(
    @Param("userId") userId: string,
    @Param("organizationId") organizationId: string,
  ) {
    return this.business.listApiKeys(userId, organizationId);
  }

  @Post("webhooks")
  registerWebhook(@Body() body: RegisterWebhookDto) {
    return this.business.registerWebhook(body);
  }

  @Get("webhooks/:userId/:organizationId")
  listWebhooks(
    @Param("userId") userId: string,
    @Param("organizationId") organizationId: string,
  ) {
    return this.business.listWebhooks(userId, organizationId);
  }

  @Post("webhooks/deliver/:organizationId")
  deliver(@Param("organizationId") organizationId: string) {
    return this.business.deliverPendingWebhooks(organizationId);
  }

  @Get("portal/:userId/:organizationId")
  portal(
    @Param("userId") userId: string,
    @Param("organizationId") organizationId: string,
  ) {
    return this.business.portalSnapshot(userId, organizationId);
  }

  /** Public B2B payout — sandbox keys always; live keys when B2B_SANDBOX_ONLY=false */
  @Public()
  @Post("sandbox/payouts")
  sandboxPayout(
    @Headers("authorization") authorization: string | undefined,
    @Body() body: SandboxPayoutDto,
  ) {
    const apiKey = (authorization ?? "").replace(/^Bearer\s+/i, "").trim();
    return this.business.sandboxPayout({ ...body, apiKey });
  }

  @Public()
  @Post("payouts")
  livePayout(
    @Headers("authorization") authorization: string | undefined,
    @Body() body: SandboxPayoutDto,
  ) {
    const apiKey = (authorization ?? "").replace(/^Bearer\s+/i, "").trim();
    return this.business.sandboxPayout({ ...body, apiKey });
  }

  @Public()
  @Get("sandbox/wallet")
  sandboxWallet(@Headers("authorization") authorization: string | undefined) {
    const apiKey = (authorization ?? "").replace(/^Bearer\s+/i, "").trim();
    return this.business.sandboxWallet(apiKey);
  }

  @Public()
  @Get("sandbox/cards")
  sandboxCards(@Headers("authorization") authorization: string | undefined) {
    const apiKey = (authorization ?? "").replace(/^Bearer\s+/i, "").trim();
    return this.business.sandboxCards(apiKey);
  }

  @Public()
  @Get("sandbox/bills/catalog")
  sandboxBills(
    @Headers("authorization") authorization: string | undefined,
  ) {
    const apiKey = (authorization ?? "").replace(/^Bearer\s+/i, "").trim();
    return this.business.sandboxBillsCatalog(apiKey);
  }

  @Public()
  @Post("sandbox/crypto/quote")
  sandboxCryptoQuote(
    @Headers("authorization") authorization: string | undefined,
    @Body() body: { pair: string; side: "buy" | "sell"; amountMinor: string },
  ) {
    const apiKey = (authorization ?? "").replace(/^Bearer\s+/i, "").trim();
    return this.business.sandboxCryptoQuote({ ...body, apiKey });
  }
}
