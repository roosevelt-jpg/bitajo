import { Module } from "@nestjs/common";
import { PaymentsModule } from "../payments/payments.module";
import { SupportModule } from "../support/support.module";
import { AccountController } from "./account.controller";
import { AccountService } from "./account.service";

@Module({
  imports: [PaymentsModule, SupportModule],
  controllers: [AccountController],
  providers: [AccountService],
})
export class AccountModule {}
