import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { APP_GUARD } from "@nestjs/core";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { KycModule } from "./kyc/kyc.module";
import { LedgerModule } from "./ledger/ledger.module";
import { WalletsModule } from "./wallets/wallets.module";
import { ConvertModule } from "./convert/convert.module";
import { WebhooksModule } from "./webhooks/webhooks.module";
import { HealthModule } from "./health/health.module";
import { PaymentsModule } from "./payments/payments.module";
import { FeatureFlagsModule } from "./common/feature-flags/feature-flags.module";
import { AuditModule } from "./common/audit/audit.module";
import { UsdModule } from "./usd/usd.module";
import { GiftCardsModule } from "./gift-cards/gift-cards.module";
import { BillsModule } from "./bills/bills.module";
import { CardsModule } from "./cards/cards.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([
      {
        name: "default",
        ttl: 60_000,
        limit: 120,
      },
      {
        name: "auth",
        ttl: 60_000,
        limit: 20,
      },
    ]),
    PrismaModule,
    AuditModule,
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
    HealthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
