import { Module } from "@nestjs/common";
import { WalletsModule } from "../wallets/wallets.module";
import { PaymentsModule } from "../payments/payments.module";
import { SupportModule } from "../support/support.module";
import { AssistantController } from "./assistant.controller";
import { AssistantService } from "./assistant.service";

@Module({
  imports: [WalletsModule, PaymentsModule, SupportModule],
  controllers: [AssistantController],
  providers: [AssistantService],
})
export class AssistantModule {}
