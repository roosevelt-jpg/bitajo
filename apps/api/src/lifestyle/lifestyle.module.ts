import { Module } from "@nestjs/common";
import { TransfersModule } from "../transfers/transfers.module";
import { LifestyleController } from "./lifestyle.controller";
import { LifestyleService } from "./lifestyle.service";

@Module({
  imports: [TransfersModule],
  controllers: [LifestyleController],
  providers: [LifestyleService],
})
export class LifestyleModule {}
