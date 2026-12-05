import { Module } from "@nestjs/common";
import { LedgerModule } from "../ledger/ledger.module";
import { ConvertController } from "./convert.controller";
import { ConvertService } from "./convert.service";

@Module({
  imports: [LedgerModule],
  controllers: [ConvertController],
  providers: [ConvertService],
  exports: [ConvertService],
})
export class ConvertModule {}
