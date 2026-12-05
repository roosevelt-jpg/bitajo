import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { IsString, MinLength } from "class-validator";
import { SupportService } from "./support.service";

class CreateTicketDto {
  @IsString()
  userId!: string;

  @IsString()
  @MinLength(3)
  subject!: string;

  @IsString()
  @MinLength(10)
  body!: string;
}

@Controller("support")
export class SupportController {
  constructor(private readonly support: SupportService) {}

  @Post("tickets")
  create(@Body() body: CreateTicketDto) {
    return this.support.create(body);
  }

  @Get("tickets/:userId")
  list(@Param("userId") userId: string) {
    return this.support.list(userId);
  }
}
