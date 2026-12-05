import { Module } from "@nestjs/common";
import { SavingsController } from "./savings.controller";
import { SavingsService } from "./savings.service";
import { SavingsScheduler } from "./savings.scheduler";
import { LedgerModule } from "../ledger/ledger.module";

@Module({
  imports: [LedgerModule],
  controllers: [SavingsController],
  providers: [SavingsService, SavingsScheduler],
  exports: [SavingsService],
})
export class SavingsModule {}
