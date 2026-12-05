import { Module } from "@nestjs/common";
import { UsdController } from "./usd.controller";
import { UsdService } from "./usd.service";
import { LedgerModule } from "../ledger/ledger.module";

@Module({
  imports: [LedgerModule],
  controllers: [UsdController],
  providers: [UsdService],
  exports: [UsdService],
})
export class UsdModule {}
