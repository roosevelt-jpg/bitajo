import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { IsString, MinLength } from "class-validator";
import { AccountService } from "./account.service";

class AvatarDto {
  @IsString()
  @MinLength(32)
  avatarData!: string;
}

class HandleDto {
  @IsString()
  @MinLength(3)
  handle!: string;
}

@Controller("account")
export class AccountController {
  constructor(private readonly account: AccountService) {}

  @Get("profile/:userId")
  profile(@Param("userId") userId: string) {
    return this.account.profile(userId);
  }

  @Post("profile/:userId/handle")
  setHandle(@Param("userId") userId: string, @Body() body: HandleDto) {
    return this.account.setHandle(userId, body.handle);
  }

  @Post("profile/:userId/avatar")
  saveAvatar(@Param("userId") userId: string, @Body() body: AvatarDto) {
    return this.account.saveAvatar(userId, body.avatarData);
  }

  @Get("notifications/:userId")
  notifications(@Param("userId") userId: string) {
    return this.account.notifications(userId);
  }

  @Post("notifications/:userId/read")
  markRead(@Param("userId") userId: string) {
    return this.account.markRead(userId);
  }
}
