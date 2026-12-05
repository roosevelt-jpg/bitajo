import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { CardsController } from "./cards.controller";
import { CardsService } from "./cards.service";
import { LedgerModule } from "../ledger/ledger.module";

@Module({
  imports: [LedgerModule, AuthModule],
  controllers: [CardsController],
  providers: [CardsService],
  exports: [CardsService],
})
export class CardsModule {}
