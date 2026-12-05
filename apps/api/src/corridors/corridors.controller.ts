import { BadRequestException, Controller, Get, Param } from "@nestjs/common";
import { CorridorsService } from "./corridors.service";
import { Public } from "../auth/decorators/public.decorator";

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
}
