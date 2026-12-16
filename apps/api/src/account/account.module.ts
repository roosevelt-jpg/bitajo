import { Module } from "@nestjs/common";
import { PaymentsModule } from "../payments/payments.module";
import { SupportModule } from "../support/support.module";
import { AuditModule } from "../common/audit/audit.module";
import { NotifyModule } from "../common/notify/notify.module";
import { AccountController } from "./account.controller";
import { AccountService } from "./account.service";

@Module({
  imports: [PaymentsModule, SupportModule, AuditModule, NotifyModule],
  controllers: [AccountController],
  providers: [AccountService],
})
export class AccountModule {}
