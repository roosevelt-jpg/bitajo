import { Body, Controller, Post, Req } from "@nestjs/common";
import { IsString, MinLength } from "class-validator";
import { AssistantService } from "./assistant.service";

class AskDto {
  @IsString()
  userId!: string;

  @IsString()
  @MinLength(2)
  question!: string;
}

class EscalateDto {
  @IsString()
  userId!: string;

  @IsString()
  @MinLength(2)
  question!: string;

  @IsString()
  transcript!: string;
}

@Controller("assistant")
export class AssistantController {
  constructor(private readonly assistant: AssistantService) {}

  @Post("ask")
  ask(@Req() req: { user?: { userId?: string } }, @Body() body: AskDto) {
    const userId = req.user?.userId || body.userId;
    return this.assistant.ask(userId, body.question);
  }

  @Post("escalate")
  escalate(@Req() req: { user?: { userId?: string } }, @Body() body: EscalateDto) {
    const userId = req.user?.userId || body.userId;
    return this.assistant.escalate(userId, body.question, body.transcript);
  }
}
