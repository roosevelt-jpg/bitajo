import { Module } from "@nestjs/common";
import { WalletsController } from "./wallets.controller";
import { WalletsService } from "./wallets.service";
import { LedgerModule } from "../ledger/ledger.module";
import { AuditModule } from "../common/audit/audit.module";

@Module({
  imports: [LedgerModule, AuditModule],
  controllers: [WalletsController],
  providers: [WalletsService],
  exports: [WalletsService],
})
export class WalletsModule {}
