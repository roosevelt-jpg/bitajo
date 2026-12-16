import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { APP_GUARD } from "@nestjs/core";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { JwtAuthGuard } from "./auth/guards/jwt-auth.guard";
import { KycModule } from "./kyc/kyc.module";
import { LedgerModule } from "./ledger/ledger.module";
import { WalletsModule } from "./wallets/wallets.module";
import { ConvertModule } from "./convert/convert.module";
import { WebhooksModule } from "./webhooks/webhooks.module";
import { HealthModule } from "./health/health.module";
import { PaymentsModule } from "./payments/payments.module";
import { FeatureFlagsModule } from "./common/feature-flags/feature-flags.module";
import { AuditModule } from "./common/audit/audit.module";
import { NotifyModule } from "./common/notify/notify.module";
import { UsdModule } from "./usd/usd.module";
import { GiftCardsModule } from "./gift-cards/gift-cards.module";
import { BillsModule } from "./bills/bills.module";
import { CardsModule } from "./cards/cards.module";
import { SavingsModule } from "./savings/savings.module";
import { CheckoutModule } from "./checkout/checkout.module";
import { ReferralsModule } from "./referrals/referrals.module";
import { BusinessModule } from "./business/business.module";
import { CorridorsModule } from "./corridors/corridors.module";
import { FraudModule } from "./fraud/fraud.module";
import { OpsModule } from "./ops/ops.module";
import { TravelRuleModule } from "./travel-rule/travel-rule.module";
import { SupportModule } from "./support/support.module";
import { TransfersModule } from "./transfers/transfers.module";
import { MarketsModule } from "./markets/markets.module";
import { AccountModule } from "./account/account.module";
import { AssistantModule } from "./assistant/assistant.module";
import { LifestyleModule } from "./lifestyle/lifestyle.module";
import { P2pModule } from "./p2p/p2p.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([
      {
        name: "default",
        ttl: 60_000,
        limit: 90,
      },
      {
        name: "auth",
        ttl: 60_000,
        limit: 12,
      },
      {
        name: "money",
        ttl: 60_000,
        limit: 40,
      },
    ]),
    PrismaModule,
    AuditModule,
    NotifyModule,
    FeatureFlagsModule,
    AuthModule,
    KycModule,
    LedgerModule,
    WalletsModule,
    PaymentsModule,
    ConvertModule,
    WebhooksModule,
    UsdModule,
    GiftCardsModule,
    BillsModule,
    CardsModule,
    SavingsModule,
    CheckoutModule,
    ReferralsModule,
    BusinessModule,
    CorridorsModule,
    FraudModule,
    OpsModule,
    TravelRuleModule,
    SupportModule,
    TransfersModule,
    MarketsModule,
    AccountModule,
    AssistantModule,
    LifestyleModule,
    P2pModule,
    HealthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
