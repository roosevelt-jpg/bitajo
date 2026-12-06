import { Module } from "@nestjs/common";
import { LedgerModule } from "../ledger/ledger.module";
import { AuthModule } from "../auth/auth.module";
import { WalletsModule } from "../wallets/wallets.module";
import { ConvertController } from "./convert.controller";
import { ConvertService } from "./convert.service";

@Module({
  imports: [LedgerModule, AuthModule, WalletsModule],
  controllers: [ConvertController],
  providers: [ConvertService],
  exports: [ConvertService],
})
export class ConvertModule {}
