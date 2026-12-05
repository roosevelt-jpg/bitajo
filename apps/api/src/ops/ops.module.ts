import { Module } from "@nestjs/common";
import { OpsController } from "./ops.controller";
import { OpsService } from "./ops.service";
import { CorridorsModule } from "../corridors/corridors.module";

@Module({
  imports: [CorridorsModule],
  controllers: [OpsController],
  providers: [OpsService],
})
export class OpsModule {}
