import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { IsIn, IsOptional, IsString, MinLength } from "class-validator";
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

class CountryStartDto {
  @IsString()
  @IsIn(["NG", "GH", "KE", "ZA", "UG", "RW"])
  toCountry!: string;
}

class CountryTokenDto {
  @IsString()
  requestId!: string;

  @IsString()
  @MinLength(4)
  token!: string;
}

class CountryOtpDto {
  @IsString()
  requestId!: string;

  @IsString()
  @MinLength(4)
  otp!: string;
}

class CountryFaceDto {
  @IsString()
  requestId!: string;

  @IsString()
  @MinLength(4)
  storageKey!: string;
}

class CountryDeviceDto {
  @IsString()
  requestId!: string;

  @IsString()
  @MinLength(8)
  deviceFingerprint!: string;

  @IsOptional()
  @IsString()
  platform?: string;
}

class CountryApplyDto {
  @IsString()
  requestId!: string;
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

  @Post("country-change/:userId/start")
  startCountryChange(
    @Param("userId") userId: string,
    @Body() body: CountryStartDto,
  ) {
    return this.account.startCountryChange({
      userId,
      toCountry: body.toCountry,
    });
  }

  @Post("country-change/:userId/email")
  confirmCountryEmail(
    @Param("userId") userId: string,
    @Body() body: CountryTokenDto,
  ) {
    return this.account.confirmCountryEmail({
      userId,
      requestId: body.requestId,
      token: body.token,
    });
  }

  @Post("country-change/:userId/phone")
  confirmCountryPhone(
    @Param("userId") userId: string,
    @Body() body: CountryOtpDto,
  ) {
    return this.account.confirmCountryPhone({
      userId,
      requestId: body.requestId,
      otp: body.otp,
    });
  }

  @Post("country-change/:userId/face")
  confirmCountryFace(
    @Param("userId") userId: string,
    @Body() body: CountryFaceDto,
  ) {
    return this.account.confirmCountryFace({
      userId,
      requestId: body.requestId,
      storageKey: body.storageKey,
    });
  }

  @Post("country-change/:userId/device")
  confirmCountryDevice(
    @Param("userId") userId: string,
    @Body() body: CountryDeviceDto,
  ) {
    return this.account.confirmCountryDevice({
      userId,
      requestId: body.requestId,
      deviceFingerprint: body.deviceFingerprint,
      platform: body.platform,
    });
  }

  @Post("country-change/:userId/apply")
  applyCountryChange(
    @Param("userId") userId: string,
    @Body() body: CountryApplyDto,
  ) {
    return this.account.applyCountryChange({
      userId,
      requestId: body.requestId,
    });
  }
}
