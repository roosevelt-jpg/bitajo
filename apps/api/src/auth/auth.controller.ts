import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Req,
  ServiceUnavailableException,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { IsEmail, IsIn, IsOptional, IsString, Length, MinLength } from "class-validator";
import type { Request } from "express";
import { AuthService } from "./auth.service";
import { PinService } from "./pin.service";
import { SupabaseAuthService } from "./supabase-auth.service";
import { FirebaseAuthService } from "./firebase-auth.service";
import { PhoneOtpService } from "./phone-otp.service";
import { PresenceService } from "./presence.service";
import { PairingService } from "./pairing.service";
import { mergeTelemetry } from "./login-telemetry";
import { Public } from "./decorators/public.decorator";
import { CurrentUser } from "./decorators/current-user.decorator";

const FIREBASE_UNCONFIGURED =
  "Firebase Auth is not configured on this API. Set FIREBASE_PROJECT_ID. Password sessions are disabled.";
const FIREBASE_CLIENT_PATH =
  "Customer sign-in uses Firebase Authentication. Sign in on the client, then POST /v1/auth/firebase/ensure with the ID token.";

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

class PasswordResetDto {
  @IsEmail()
  email!: string;
}

class SetPinDto {
  @IsString()
  userId!: string;

  @IsString()
  @Length(6, 6)
  pin!: string;
}

class SupabaseEnsureDto {
  @IsString()
  deviceFingerprint!: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  countryCode?: string;

  @IsOptional()
  @IsString()
  platform?: string;
}

class FirebaseEnsureDto {
  @IsString()
  deviceFingerprint!: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  countryCode?: string;

  @IsOptional()
  @IsString()
  phoneClaimToken?: string;

  @IsOptional()
  @IsString()
  platform?: string;

  @IsOptional()
  @IsString()
  totpCode?: string;

  @IsOptional()
  @IsString()
  challengeCode?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsString()
  region?: string;

  @IsOptional()
  @IsString()
  areaCode?: string;

  @IsOptional()
  @IsString()
  imei?: string;

  @IsOptional()
  @IsString()
  timezone?: string;

  @IsOptional()
  @IsString()
  locale?: string;
}

class PairStartDto {
  @IsIn(["signup", "login"])
  purpose!: "signup" | "login";
}

class PairPollDto {
  @IsString()
  secret!: string;
}

class PairCompleteDto {
  @IsString()
  id!: string;

  @IsString()
  secret!: string;

  @IsString()
  userId!: string;

  @IsString()
  idToken!: string;

  @IsOptional()
  @IsString()
  refreshToken?: string;
}

class PhoneOtpSendDto {
  @IsString()
  phone!: string;

  @IsOptional()
  @IsString()
  email?: string;
}

class PhoneOtpConfirmDto {
  @IsString()
  phone!: string;

  @IsString()
  @Length(4, 8)
  otp!: string;
}

class PresenceDto {
  @IsString()
  userId!: string;

  @IsIn(["face", "voice"])
  method!: "face" | "voice";

  @IsString()
  @MinLength(8)
  deviceFingerprint!: string;
}

@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly pin: PinService,
    private readonly supabaseAuth: SupabaseAuthService,
    private readonly firebaseAuth: FirebaseAuthService,
    private readonly phoneOtp: PhoneOtpService,
    private readonly presence: PresenceService,
    private readonly pairing: PairingService,
  ) {}

  private rejectPasswordSession(): never {
    if (!this.firebaseAuth.isConfigured()) {
      throw new ServiceUnavailableException(FIREBASE_UNCONFIGURED);
    }
    throw new BadRequestException(FIREBASE_CLIENT_PATH);
  }

  @Public()
  @Post("signup")
  @Throttle({ auth: { limit: 10, ttl: 60_000 } })
  signup(@Body() _body: SignupDto) {
    this.rejectPasswordSession();
  }

  @Public()
  @Post("login")
  @Throttle({ auth: { limit: 20, ttl: 60_000 } })
  login(@Body() _body: LoginDto, @Req() _req: Request) {
    this.rejectPasswordSession();
  }

  @Public()
  @Post("refresh")
  @Throttle({ auth: { limit: 30, ttl: 60_000 } })
  refresh(@Body() body: RefreshDto) {
    if (!this.firebaseAuth.isConfigured()) {
      throw new ServiceUnavailableException(FIREBASE_UNCONFIGURED);
    }
    return this.auth.refresh(body.refreshToken);
  }

  /**
   * Sync Supabase Auth → Sawa User after web login/signup.
   * Authorization: Bearer <supabase access token>
   * Admin CMS stays on OPS_API_KEY — do not use this for ops.
   */
  @Public()
  @Post("supabase/ensure")
  @Throttle({ auth: { limit: 20, ttl: 60_000 } })
  ensureSupabase(
    @Headers("authorization") authorization: string | undefined,
    @Body() body: SupabaseEnsureDto,
  ) {
    const token =
      typeof authorization === "string" && authorization.startsWith("Bearer ")
        ? authorization.slice("Bearer ".length).trim()
        : "";
    return this.supabaseAuth.ensureFromAccessToken({
      accessToken: token,
      phone: body.phone,
      countryCode: body.countryCode,
      deviceFingerprint: body.deviceFingerprint,
      platform: body.platform,
    });
  }

  @Public()
  @Get("supabase/status")
  supabaseStatus() {
    return { configured: this.supabaseAuth.isConfigured() };
  }

  /**
   * Sync Firebase Auth → wallet User after web/mobile sign-in.
   * Authorization: Bearer <Firebase ID token>
   */
  @Public()
  @Post("firebase/ensure")
  @Throttle({ auth: { limit: 20, ttl: 60_000 } })
  ensureFirebase(
    @Headers("authorization") authorization: string | undefined,
    @Body() body: FirebaseEnsureDto,
    @Req() req: Request,
  ) {
    const token =
      typeof authorization === "string" && authorization.startsWith("Bearer ")
        ? authorization.slice("Bearer ".length).trim()
        : "";
    const telemetry = mergeTelemetry(req, body);
    return this.firebaseAuth.ensureFromIdToken({
      idToken: token,
      phone: body.phone,
      countryCode: body.countryCode,
      phoneClaimToken: body.phoneClaimToken,
      deviceFingerprint: body.deviceFingerprint,
      platform: body.platform,
      totpCode: body.totpCode,
      challengeCode: body.challengeCode,
      ip: telemetry.ip,
      userAgent: telemetry.userAgent,
      telemetry,
    });
  }

  @Public()
  @Post("pair/start")
  @Throttle({ auth: { limit: 20, ttl: 60_000 } })
  pairStart(@Body() body: PairStartDto) {
    return this.pairing.start(body.purpose);
  }

  @Public()
  @Post("pair/:id/poll")
  @Throttle({ auth: { limit: 60, ttl: 60_000 } })
  pairPoll(@Param("id") id: string, @Body() body: PairPollDto) {
    return this.pairing.poll(id, body.secret);
  }

  @Public()
  @Post("pair/complete")
  @Throttle({ auth: { limit: 20, ttl: 60_000 } })
  pairComplete(@Body() body: PairCompleteDto) {
    return this.pairing.complete(body);
  }

  @Public()
  @Post("phone/otp/send")
  @Throttle({ auth: { limit: 8, ttl: 60_000 } })
  sendPhoneOtp(@Body() body: PhoneOtpSendDto) {
    return this.phoneOtp.sendSignupOtp(body);
  }

  @Public()
  @Post("phone/otp/confirm")
  @Throttle({ auth: { limit: 12, ttl: 60_000 } })
  confirmPhoneOtp(@Body() body: PhoneOtpConfirmDto) {
    return this.phoneOtp.confirmSignupOtp(body);
  }

  @Post("presence/attest")
  @Throttle({ auth: { limit: 30, ttl: 60_000 } })
  attestPresence(@Body() body: PresenceDto) {
    return this.presence.issue(body);
  }

  @Public()
  @Post("email/verification")
  @Throttle({ auth: { limit: 5, ttl: 60_000 } })
  requestVerification(@Headers("authorization") authorization: string | undefined) {
    const token =
      typeof authorization === "string" && authorization.startsWith("Bearer ")
        ? authorization.slice("Bearer ".length).trim()
        : "";
    return this.firebaseAuth.sendVerificationEmail(token);
  }

  @Public()
  @Post("email/password-reset")
  @Throttle({ auth: { limit: 5, ttl: 60_000 } })
  requestPasswordReset(@Body() body: PasswordResetDto, @Req() req: Request) {
    return this.firebaseAuth.sendPasswordResetEmail(body.email, clientIp(req));
  }

  @Public()
  @Get("firebase/status")
  firebaseStatus() {
    return { configured: this.firebaseAuth.isConfigured() };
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
