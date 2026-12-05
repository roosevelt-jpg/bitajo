import { Body, Controller, Post } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { IsEmail, IsOptional, IsString, MinLength } from "class-validator";
import { AuthService } from "./auth.service";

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

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("signup")
  @Throttle({ auth: { limit: 10, ttl: 60_000 } })
  signup(@Body() body: SignupDto) {
    return this.auth.signup(body);
  }

  @Post("login")
  @Throttle({ auth: { limit: 20, ttl: 60_000 } })
  login(@Body() body: LoginDto) {
    return this.auth.login(body);
  }

  @Post("totp/enroll")
  enroll(@Body() body: TotpEnrollDto) {
    return this.auth.enrollTotp(body.userId);
  }

  @Post("totp/confirm")
  confirm(@Body() body: TotpConfirmDto) {
    return this.auth.confirmTotp(body.userId, body.code);
  }
}
