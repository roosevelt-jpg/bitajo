import { Module } from "@nestjs/common";
import { BusinessController } from "./business.controller";
import { BusinessService } from "./business.service";
import { LedgerModule } from "../ledger/ledger.module";
import { CheckoutModule } from "../checkout/checkout.module";

@Module({
  imports: [LedgerModule, CheckoutModule],
  controllers: [BusinessController],
  providers: [BusinessService],
  exports: [BusinessService],
})
export class BusinessModule {}
