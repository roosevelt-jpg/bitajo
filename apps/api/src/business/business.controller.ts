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
import { CheckoutService } from "../checkout/checkout.service";
import { Public } from "../auth/decorators/public.decorator";
import { businessOpenApiDocument } from "./business-openapi";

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

class SandboxCheckoutDto {
  @IsIn(["NGN", "GHS", "USD", "USDT", "USDC"])
  assetCode!: "NGN" | "GHS" | "USD" | "USDT" | "USDC";

  @IsString()
  amountMinor!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  successUrl?: string;

  @IsOptional()
  @IsString()
  cancelUrl?: string;

  @IsString()
  @MinLength(8)
  idempotencyKey!: string;
}

@Controller("business")
export class BusinessController {
  constructor(
    private readonly business: BusinessService,
    private readonly checkout: CheckoutService,
  ) {}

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

  /** Create a checkout session with a merchant API key (plugins + server integrations). */
  @Public()
  @Post("sandbox/checkout/sessions")
  async sandboxCheckout(
    @Headers("authorization") authorization: string | undefined,
    @Body() body: SandboxCheckoutDto,
  ) {
    const apiKey = (authorization ?? "").replace(/^Bearer\s+/i, "").trim();
    const merchant = await this.business.resolveApiKeyMerchant(apiKey);
    return this.checkout.createSession({
      merchantUserId: merchant.userId,
      organizationId: merchant.organizationId,
      assetCode: body.assetCode,
      amountMinor: body.amountMinor,
      description: body.description,
      successUrl: body.successUrl,
      cancelUrl: body.cancelUrl,
      idempotencyKey: body.idempotencyKey,
    });
  }

  /** OpenAPI-style JSON of business + checkout integration endpoints. */
  @Public()
  @Get("openapi.json")
  openApi() {
    return businessOpenApiDocument();
  }
}
