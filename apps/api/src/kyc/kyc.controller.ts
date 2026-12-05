import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { IsIn, IsOptional, IsString, MinLength } from "class-validator";
import { KycService } from "./kyc.service";

class StartKycDto {
  @IsString()
  userId!: string;

  @IsOptional()
  @IsIn(["L1", "L2"])
  tierTarget?: "L1" | "L2";
}

class DocDto {
  @IsString()
  userId!: string;

  @IsString()
  caseId!: string;

  @IsString()
  docType!: string;

  @IsString()
  @MinLength(3)
  storageKey!: string;

  @IsOptional()
  @IsString()
  contentHash?: string;
}

class LivenessDto {
  @IsString()
  userId!: string;

  @IsString()
  caseId!: string;

  @IsString()
  @MinLength(3)
  selfieStorageKey!: string;
}

class CaseActionDto {
  @IsString()
  userId!: string;

  @IsString()
  caseId!: string;
}

@Controller("kyc")
export class KycController {
  constructor(private readonly kyc: KycService) {}

  @Post("start")
  start(@Body() body: StartKycDto) {
    return this.kyc.startCase(body.userId, body.tierTarget ?? "L1");
  }

  @Post("documents")
  documents(@Body() body: DocDto) {
    return this.kyc.submitDocument(body);
  }

  @Post("liveness")
  liveness(@Body() body: LivenessDto) {
    return this.kyc.submitLiveness(body);
  }

  @Post("screen")
  screen(@Body() body: CaseActionDto) {
    return this.kyc.runScreening(body);
  }

  @Post("decide")
  decide(@Body() body: CaseActionDto) {
    return this.kyc.decide(body);
  }

  @Get(":userId")
  status(@Param("userId") userId: string) {
    return this.kyc.getStatus(userId);
  }
}
