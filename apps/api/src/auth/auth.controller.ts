import { Body, Controller, Get, Post, Req } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { IsEmail, IsOptional, IsString, Length, MinLength } from "class-validator";
import type { Request } from "express";
import { AuthService } from "./auth.service";
import { PinService } from "./pin.service";
import { Public } from "./decorators/public.decorator";
import { CurrentUser } from "./decorators/current-user.decorator";

function clientIp(req: Request): string | undefined {
  const xf = req.headers["x-forwarded-for"];
  if (typeof xf === "string" && xf.length > 0) return xf.split(",")[0]?.trim();
  return req.ip || req.socket?.remoteAddress || undefined;
}

class SignupDto {
  @IsEmail()
  email!: string;

  @IsString()
  phone!: string;

  @IsString()
  @MinLength(10)
  password!: string;

  @IsString()
  countryCode!: string;

  @IsString()
  deviceFingerprint!: string;

  @IsOptional()
  @IsString()
  platform?: string;
}

class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  password!: string;

  @IsString()
  deviceFingerprint!: string;

  @IsOptional()
  @IsString()
  totpCode?: string;
}

class TotpConfirmDto {
  @IsString()
  userId!: string;

  @IsString()
  code!: string;
}

class TotpEnrollDto {
  @IsString()
  userId!: string;
}

class RefreshDto {
  @IsString()
  refreshToken!: string;
}

class SetPinDto {
  @IsString()
  userId!: string;

  @IsString()
  @Length(6, 6)
  pin!: string;
}

@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly pin: PinService,
  ) {}

  @Public()
  @Post("signup")
  @Throttle({ auth: { limit: 10, ttl: 60_000 } })
  signup(@Body() body: SignupDto) {
    return this.auth.signup(body);
  }

  @Public()
  @Post("login")
  @Throttle({ auth: { limit: 20, ttl: 60_000 } })
  login(@Body() body: LoginDto, @Req() req: Request) {
    return this.auth.login({
      ...body,
      ip: clientIp(req),
      userAgent: typeof req.headers["user-agent"] === "string" ? req.headers["user-agent"] : undefined,
    });
  }

  @Public()
  @Post("refresh")
  @Throttle({ auth: { limit: 30, ttl: 60_000 } })
  refresh(@Body() body: RefreshDto) {
    return this.auth.refresh(body.refreshToken);
  }

  @Post("logout")
  logout(
    @CurrentUser() user: { userId: string },
    @Body() body: RefreshDto,
  ) {
    return this.auth.revoke(user.userId, body.refreshToken);
  }

  @Post("totp/enroll")
  enroll(@Body() body: TotpEnrollDto) {
    return this.auth.enrollTotp(body.userId);
  }

  @Post("totp/confirm")
  confirm(@Body() body: TotpConfirmDto) {
    return this.auth.confirmTotp(body.userId, body.code);
  }

  @Post("pin/set")
  setPin(@Body() body: SetPinDto) {
    return this.pin.setPin(body.userId, body.pin);
  }

  @Get("pin/status")
  async pinStatus(@CurrentUser() user: { userId: string }) {
    return { set: await this.pin.hasPin(user.userId) };
  }
}
