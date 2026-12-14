import { Body, BadRequestException, Controller, Get, Param, Post } from "@nestjs/common";
import { IsIn, IsString, MinLength } from "class-validator";
import { CorridorsService } from "./corridors.service";
import { Public } from "../auth/decorators/public.decorator";

class ExpansionVaDto {
  @IsString()
  userId!: string;

  @IsIn(["KE", "ZA", "UG", "RW"])
  countryCode!: "KE" | "ZA" | "UG" | "RW";

  @IsString()
  accountName!: string;
}

class ExpansionEnquiryDto {
  @IsIn(["KE", "ZA", "UG", "RW"])
  countryCode!: "KE" | "ZA" | "UG" | "RW";

  @IsString()
  bankCode!: string;

  @IsString()
  accountNumber!: string;
}

class ExpansionPayoutDto {
  @IsString()
  userId!: string;

  @IsIn(["KE", "ZA", "UG", "RW"])
  countryCode!: "KE" | "ZA" | "UG" | "RW";

  @IsString()
  amountMinor!: string;

  @IsString()
  bankCode!: string;

  @IsString()
  accountNumber!: string;

  @IsString()
  accountName!: string;

  @IsString()
  @MinLength(8)
  idempotencyKey!: string;

  @IsString()
  pin!: string;
}

@Controller("corridors")
export class CorridorsController {
  constructor(private readonly corridors: CorridorsService) {}

  @Public()
  @Get()
  list() {
    return this.corridors.list();
  }

  @Get("smoke/:countryCode")
  smoke(@Param("countryCode") countryCode: string) {
    if (!["KE", "ZA", "UG", "RW"].includes(countryCode)) {
      throw new BadRequestException("countryCode must be KE|ZA|UG|RW");
    }
    return this.corridors.smokeTest(countryCode as "KE" | "ZA" | "UG" | "RW");
  }

  @Post("virtual-account")
  virtualAccount(@Body() body: ExpansionVaDto) {
    return this.corridors.createVirtualAccount(body);
  }

  @Post("name-enquiry")
  nameEnquiry(@Body() body: ExpansionEnquiryDto) {
    return this.corridors.nameEnquiry(body);
  }

  @Post("payout")
  payout(@Body() body: ExpansionPayoutDto) {
    return this.corridors.initiatePayout(body);
  }
}
