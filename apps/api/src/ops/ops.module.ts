import { Module } from "@nestjs/common";
import { OpsController } from "./ops.controller";
import { OpsService } from "./ops.service";
import { OpsAuthGuard } from "./ops-auth.guard";
import { CorridorsModule } from "../corridors/corridors.module";
import { KycModule } from "../kyc/kyc.module";
import { AuthModule } from "../auth/auth.module";

@Module({
  imports: [CorridorsModule, KycModule, AuthModule],
  controllers: [OpsController],
  providers: [OpsService, OpsAuthGuard],
})
export class OpsModule {}
