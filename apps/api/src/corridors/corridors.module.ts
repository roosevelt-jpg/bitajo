import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { LedgerModule } from "../ledger/ledger.module";
import { CorridorsController } from "./corridors.controller";
import { CorridorsService } from "./corridors.service";

@Module({
  imports: [AuthModule, LedgerModule],
  controllers: [CorridorsController],
  providers: [CorridorsService],
  exports: [CorridorsService],
})
export class CorridorsModule {}
