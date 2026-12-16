import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { LedgerModule } from "../ledger/ledger.module";
import { P2pController } from "./p2p.controller";
import { P2pService } from "./p2p.service";

@Module({
  imports: [LedgerModule, AuthModule],
  controllers: [P2pController],
  providers: [P2pService],
})
export class P2pModule {}
