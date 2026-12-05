import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { IsIn, IsOptional, IsString } from "class-validator";
import { KycService } from "./kyc.service";

class StartKycDto {
  @IsString()
  userId!: string;

  @IsOptional()
  @IsIn(["L1", "L2"])
  tierTarget?: "L1" | "L2";
}

@Controller("kyc")
export class KycController {
  constructor(private readonly kyc: KycService) {}

  @Post("start")
  start(@Body() body: StartKycDto) {
    return this.kyc.startCase(body.userId, body.tierTarget ?? "L1");
  }

  @Get(":userId")
  status(@Param("userId") userId: string) {
    return this.kyc.getStatus(userId);
  }
}
