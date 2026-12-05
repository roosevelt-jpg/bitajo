import { Module } from "@nestjs/common";
import { OpsController } from "./ops.controller";
import { OpsService } from "./ops.service";
import { OpsAuthGuard } from "./ops-auth.guard";
import { CorridorsModule } from "../corridors/corridors.module";
import { KycModule } from "../kyc/kyc.module";

@Module({
  imports: [CorridorsModule, KycModule],
  controllers: [OpsController],
  providers: [OpsService, OpsAuthGuard],
})
export class OpsModule {}
