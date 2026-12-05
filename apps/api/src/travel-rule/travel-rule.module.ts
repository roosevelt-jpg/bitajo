import { Module } from "@nestjs/common";
import { TravelRuleController } from "./travel-rule.controller";

@Module({
  controllers: [TravelRuleController],
})
export class TravelRuleModule {}
