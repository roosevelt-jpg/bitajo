import { Module } from "@nestjs/common";
import { BillsController } from "./bills.controller";
import { BillsService } from "./bills.service";
import { LedgerModule } from "../ledger/ledger.module";

@Module({
  imports: [LedgerModule],
  controllers: [BillsController],
  providers: [BillsService],
  exports: [BillsService],
})
export class BillsModule {}
