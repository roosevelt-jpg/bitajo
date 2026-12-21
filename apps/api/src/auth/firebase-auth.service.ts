import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { authenticator } from "otplib";
import {
  HOME_FIAT,
  isWorldE164,
  isLaunchCountry,
  type LaunchCountry,
} from "@bitajo/shared";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../common/audit/audit.service";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import {
  firebaseAdminCredentialsConfigured,
  firebaseAuthConfigured,
  verifyFirebaseIdToken,
  type FirebaseIdClaims,
} from "./firebase-id-token";
import { firebaseUserExists, generateFirebaseActionLink } from "./firebase-action-links";
import { NotifyService } from "../common/notify/notify.service";
import { PhoneOtpService } from "./phone-otp.service";
import type { LoginTelemetry } from "./login-telemetry";
import { ensureStaffPrivileges } from "../common/staff-bootstrap";

const AUTH_ACTION = {
  url: "https://sawamoney.com/auth/callback",
  handleCodeInApp: false,
};

type DeviceChallenge = {
  code: string;
  reason: "new_device" | "ip_change";
  expiresAt: number;
};

const deviceChallenges = new Map<string, DeviceChallenge>();

@Injectable()
export class FirebaseAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly flags: FeatureFlagsService,
    private readonly notify: NotifyService,
    private readonly phoneOtp: PhoneOtpService,
  ) {}

  isConfigured(): boolean {
    return firebaseAuthConfigured();
  }

  assertConfigured(): void {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException(
        "Firebase Auth is not configured on this API. Set FIREBASE_PROJECT_ID (and FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY for Admin verify).",
      );
    }
  }

  async verifyIdToken(token: string): Promise<FirebaseIdClaims> {
    this.assertConfigured();
    try {
      return await verifyFirebaseIdToken(token);
    } catch (err) {
      const raw = err instanceof Error ? err.message : "";
      if (/id-token-expired|token.*expired|jwt expired/i.test(raw)) {
        throw new UnauthorizedException(
          "Firebase ID token has expired. Get a fresh ID token from your client app and try again (auth/id-token-expired).",
        );
      }
      throw new UnauthorizedException(
        raw && raw.length < 180 ? raw : "Invalid or expired Firebase ID token",
      );
    }
  }

  /**
   * Resolve an existing wallet user from verified Firebase claims.
   * Does not create users — use ensureFromIdToken for first login/signup.
   */
  async resolveUserId(claims: FirebaseIdClaims): Promise<string | null> {
    const byFirebase = await this.prisma.user.findUnique({
      where: { firebaseUid: claims.sub },
      select: { id: true },
    });
    if (byFirebase) return byFirebase.id;

    if (claims.email) {
      const byEmail = await this.prisma.user.findUnique({
        where: { email: claims.email.toLowerCase() },
        select: { id: true, firebaseUid: true },
      });
      if (byEmail) {
        if (!byEmail.firebaseUid) {
          await this.prisma.user.update({
            where: { id: byEmail.id },
            data: { firebaseUid: claims.sub },
          });
        }
        return byEmail.id;
      }
    }
    return null;
  }

  /**
   * Sync Firebase Auth identity → wallet User (create or link).
   * New users require phone + countryCode (not present on the ID token).
   */
  async ensureFromIdToken(input: {
    idToken: string;
    phone?: string;
    countryCode?: string;
    /** Required for new signups — proves phone OTP completed. */
    phoneClaimToken?: string;
    deviceFingerprint: string;
    platform?: string;
    totpCode?: string;
    challengeCode?: string;
    ip?: string;
    userAgent?: string;
    telemetry?: LoginTelemetry;
  }) {
    const claims = await this.verifyIdToken(input.idToken);
    const email = claims.email?.toLowerCase();
    if (!email) {
      throw new BadRequestException("Firebase ID token missing email claim");
    }

    let user = await this.prisma.user.findUnique({
      where: { firebaseUid: claims.sub },
      include: { devices: true },
    });

    if (!user) {
      const byEmail = await this.prisma.user.findUnique({
        where: { email },
        include: { devices: true },
      });
      if (byEmail) {
        user = await this.prisma.user.update({
          where: { id: byEmail.id },
          data: { firebaseUid: claims.sub },
          include: { devices: true },
        });
        await this.audit.record({
          actorId: user.id,
          action: "auth.firebase_linked",
          entityType: "user",
          entityId: user.id,
          metadata: { firebaseUid: claims.sub },
        });
      }
    }

    if (!user) {
      await this.flags.assertEnabled("auth.signup");
      if (!input.phone || !input.countryCode) {
        throw new BadRequestException(
          "phone and countryCode are required for first Firebase signup sync",
        );
      }
      if (!isLaunchCountry(input.countryCode)) {
        throw new BadRequestException("Country must be NG or GH");
      }
      const country = input.countryCode as LaunchCountry;
      if (!isWorldE164(input.phone)) {
        throw new BadRequestException(
          "Phone must be a world E.164 number (e.g. +14155552671)",
        );
      }
      if (!input.phoneClaimToken?.trim()) {
        throw new BadRequestException(
          "Verify your phone with OTP before creating the account",
        );
      }
      await this.phoneOtp.consumeSignupClaim(input.phone, input.phoneClaimToken);

      const homeFiat = HOME_FIAT[country];
      user = await this.prisma.user.create({
        data: {
          email,
          phone: input.phone,
          phoneVerifiedAt: new Date(),
          passwordHash: null,
          firebaseUid: claims.sub,
          countryCode: country,
          devices: {
            create: {
              fingerprint: input.deviceFingerprint,
              platform: input.platform,
              label: "Primary device",
              lastIp: input.telemetry?.ip ?? input.ip,
              city: input.telemetry?.city,
              country: input.telemetry?.country,
              region: input.telemetry?.region,
              areaCode: input.telemetry?.areaCode,
              imei: input.telemetry?.imei,
              userAgent: input.telemetry?.userAgent ?? input.userAgent?.slice(0, 240),
              timezone: input.telemetry?.timezone,
              locale: input.telemetry?.locale,
            },
          },
          wallets: {
            create: [
              { assetCode: homeFiat },
              { assetCode: "USD" },
              { assetCode: "BTC" },
              { assetCode: "ETH" },
              { assetCode: "USDT" },
              { assetCode: "USDC" },
            ],
          },
          ledgerAccounts: {
            create: [
              {
                code: `user:${email}:${homeFiat}`,
                name: `User ${homeFiat} liability`,
                assetCode: homeFiat,
                accountType: "USER_LIABILITY",
              },
              {
                code: `user:${email}:USD`,
                name: "User USD liability",
                assetCode: "USD",
                accountType: "USER_LIABILITY",
              },
              {
                code: `user:${email}:BTC`,
                name: "User BTC liability",
                assetCode: "BTC",
                accountType: "USER_LIABILITY",
              },
              {
                code: `user:${email}:ETH`,
                name: "User ETH liability",
                assetCode: "ETH",
                accountType: "USER_LIABILITY",
              },
              {
                code: `user:${email}:USDT`,
                name: "User USDT liability",
                assetCode: "USDT",
                accountType: "USER_LIABILITY",
              },
              {
                code: `user:${email}:USDC`,
                name: "User USDC liability",
                assetCode: "USDC",
                accountType: "USER_LIABILITY",
              },
            ],
          },
        },
        include: { devices: true },
      });

      await this.audit.record({
        actorId: user.id,
        action: "auth.firebase_signup",
        entityType: "user",
        entityId: user.id,
        metadata: { countryCode: country, firebaseUid: claims.sub },
      });
    } else {
      await ensureStaffPrivileges(this.prisma, user.id);
      let device = user.devices.find(
        (d) => d.fingerprint === input.deviceFingerprint && !d.revokedAt,
      );
      const isNewDevice = !device;
      const lastSession = device
        ? await this.prisma.session.findFirst({
            where: { userId: user.id, deviceId: device.id },
            orderBy: { createdAt: "desc" },
          })
        : await this.prisma.session.findFirst({
            where: { userId: user.id },
            orderBy: { createdAt: "desc" },
          });
      const previousIp = lastSession?.ip ?? undefined;
      const ipChanged = Boolean(input.ip && previousIp && previousIp !== input.ip);
      const challengeKey = `${user.id}:${input.deviceFingerprint}`;

      if (isNewDevice || ipChanged) {
        const reason: DeviceChallenge["reason"] = isNewDevice ? "new_device" : "ip_change";
        if (user.totpEnabled && user.totpSecret) {
          if (!input.totpCode) {
            throw new UnauthorizedException(
              isNewDevice
                ? "New device — enter your authenticator code"
                : "IP change — enter your authenticator code",
            );
          }
          if (!authenticator.check(input.totpCode, user.totpSecret)) {
            throw new UnauthorizedException("Invalid authenticator code");
          }
        } else {
          const pending = deviceChallenges.get(challengeKey);
          if (!input.challengeCode) {
            const code = String(Math.floor(100000 + Math.random() * 900000));
            deviceChallenges.set(challengeKey, {
              code,
              reason,
              expiresAt: Date.now() + 10 * 60_000,
            });
            await this.notify.sendActivity({
              to: user.email,
              kind: "device_verify",
              subject: isNewDevice
                ? "Verify this device for Sawa"
                : "Confirm a new IP on your Sawa account",
              html: this.notify.brandedShell({
                headline: isNewDevice ? "New device detected" : "New IP detected",
                bodyHtml: `<p>Use this code to finish signing in:</p>
                  <p style="font-size:28px;font-weight:800;letter-spacing:.2em">${code}</p>
                  <p>It expires in 10 minutes.${input.ip ? ` IP: ${input.ip}` : ""}</p>`,
                ctaLabel: "Open security",
                ctaHref: "https://sawamoney.com/security",
              }),
            });
            throw new UnauthorizedException(
              isNewDevice
                ? "New device — check your email for a verification code"
                : "IP change — check your email for a verification code",
            );
          }
          if (
            !pending ||
            pending.expiresAt < Date.now() ||
            pending.code !== input.challengeCode.trim()
          ) {
            throw new UnauthorizedException("Invalid or expired verification code");
          }
          deviceChallenges.delete(challengeKey);
        }
      }

      if (!device) {
        device = await this.prisma.device.create({
          data: {
            userId: user.id,
            fingerprint: input.deviceFingerprint,
            platform: input.platform ?? input.userAgent?.slice(0, 120),
            label: "Verified device",
            lastIp: input.telemetry?.ip ?? input.ip,
            city: input.telemetry?.city,
            country: input.telemetry?.country,
            region: input.telemetry?.region,
            areaCode: input.telemetry?.areaCode,
            imei: input.telemetry?.imei,
            userAgent: input.telemetry?.userAgent ?? input.userAgent?.slice(0, 240),
            timezone: input.telemetry?.timezone,
            locale: input.telemetry?.locale,
          },
        });
        await this.audit.record({
          actorId: user.id,
          action: "auth.new_device",
          entityType: "device",
          entityId: device.id,
          metadata: { stepUp: user.totpEnabled ? "totp" : "email", ip: input.ip },
          ip: input.ip,
        });
        await this.notify.sendActivity({
          to: user.email,
          kind: "new_device",
          subject: "New device signed in to Sawa",
          html: this.notify.brandedShell({
            headline: "New device detected",
            bodyHtml: `<p>A new device just accessed your account.</p>
              <ul><li><b>When:</b> ${new Date().toLocaleString()}</li>
              ${input.ip ? `<li><b>IP:</b> ${input.ip}</li>` : ""}</ul>
              <p>If this was not you, secure your account now.</p>`,
            ctaLabel: "Review security",
            ctaHref: "https://sawamoney.com/security",
          }),
        });
      } else {
        await this.prisma.device.update({
          where: { id: device.id },
          data: {
            lastSeenAt: new Date(),
            lastIp: input.telemetry?.ip ?? input.ip ?? device.lastIp,
            city: input.telemetry?.city ?? device.city,
            country: input.telemetry?.country ?? device.country,
            region: input.telemetry?.region ?? device.region,
            areaCode: input.telemetry?.areaCode ?? device.areaCode,
            imei: input.telemetry?.imei ?? device.imei,
            userAgent: input.telemetry?.userAgent ?? input.userAgent?.slice(0, 240) ?? device.userAgent,
            timezone: input.telemetry?.timezone ?? device.timezone,
            locale: input.telemetry?.locale ?? device.locale,
          },
        });
      }

      if (ipChanged) {
        await this.audit.record({
          actorId: user.id,
          action: "auth.ip_change",
          entityType: "device",
          entityId: device.id,
          metadata: { previousIp, ip: input.ip },
          ip: input.ip,
        });
        await this.notify.sendActivity({
          to: user.email,
          kind: "ip_change",
          subject: "Unusual IP on your Sawa account",
          html: this.notify.brandedShell({
            headline: "Sign-in from a new IP",
            bodyHtml: `<p>Your trusted device signed in from a new IP.</p>
              <ul>
                ${previousIp ? `<li><b>Previous:</b> ${previousIp}</li>` : ""}
                ${input.ip ? `<li><b>New:</b> ${input.ip}</li>` : ""}
              </ul>`,
            ctaLabel: "Review security",
            ctaHref: "https://sawamoney.com/security",
          }),
        });
      }

      const openSession = await this.prisma.session.findFirst({
        where: { userId: user.id, deviceId: device.id, revokedAt: null },
        orderBy: { createdAt: "desc" },
      });
      if (openSession) {
        await this.prisma.session.update({
          where: { id: openSession.id },
          data: {
            ip: input.ip ?? openSession.ip,
            userAgent: input.userAgent?.slice(0, 240) ?? openSession.userAgent,
            city: input.telemetry?.city ?? openSession.city,
            country: input.telemetry?.country ?? openSession.country,
            region: input.telemetry?.region ?? openSession.region,
            areaCode: input.telemetry?.areaCode ?? openSession.areaCode,
            fingerprint: input.deviceFingerprint,
            imei: input.telemetry?.imei ?? openSession.imei,
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60_000),
          },
        });
      } else {
        await this.prisma.session.create({
          data: {
            userId: user.id,
            deviceId: device.id,
            refreshTokenHash: `firebase:${claims.sub}:${Date.now()}`,
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60_000),
            ip: input.ip,
            userAgent: input.userAgent?.slice(0, 240),
            city: input.telemetry?.city,
            country: input.telemetry?.country,
            region: input.telemetry?.region,
            areaCode: input.telemetry?.areaCode,
            fingerprint: input.deviceFingerprint,
            imei: input.telemetry?.imei,
          },
        });
      }

      await this.audit.record({
        actorId: user.id,
        action: "auth.firebase_ensure",
        entityType: "user",
        entityId: user.id,
        metadata: {
          firebaseUid: claims.sub,
          ip: input.ip,
          city: input.telemetry?.city,
          country: input.telemetry?.country,
          region: input.telemetry?.region,
          areaCode: input.telemetry?.areaCode,
          fingerprint: input.deviceFingerprint,
          imei: input.telemetry?.imei ?? null,
        },
        ip: input.ip,
      });
    }

    const created = user.createdAt.getTime() > Date.now() - 5_000;
    void this.notifyAccountSession({
      email: user.email,
      created,
      emailVerified: claims.emailVerified === true,
      ip: input.ip,
      device: input.platform,
    });

    return {
      userId: user.id,
      email: user.email,
      countryCode: user.countryCode,
      firebaseUid: claims.sub,
      created,
    };
  }

  async sendVerificationEmail(idToken: string) {
    const claims = await this.verifyIdToken(idToken);
    const email = claims.email?.toLowerCase();
    if (!email) {
      throw new BadRequestException("Firebase ID token missing email claim");
    }
    if (claims.emailVerified) {
      return { queued: true, alreadyVerified: true };
    }
    await this.deliverVerification(email);
    return { queued: true, alreadyVerified: false };
  }

  async sendPasswordResetEmail(emailRaw: string, userIp?: string) {
    const email = emailRaw.trim().toLowerCase();
    try {
      this.requireAdmin();
      // Enumeration protection returns a send receipt and no link for unknown emails.
      if (!(await firebaseUserExists(email))) {
        return { queued: true };
      }
      const link = await generateFirebaseActionLink({
        requestType: "PASSWORD_RESET",
        email,
        continueUrl: "https://sawamoney.com/login",
        userIp,
      });
      const sent = await this.notify.sendPasswordReset(email, link);
      if (!sent.queued) {
        throw new ServiceUnavailableException("Could not send the password reset email");
      }
    } catch (err) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code?: string }).code)
          : "";
      if (code === "auth/user-not-found" || code === "auth/invalid-email") {
        return { queued: true };
      }
      if (!firebaseAdminCredentialsConfigured()) {
        throw new ServiceUnavailableException(
          "Branded password reset needs Firebase Admin credentials on this API.",
        );
      }
      throw err;
    }
    return { queued: true };
  }

  private async notifyAccountSession(input: {
    email: string;
    created: boolean;
    emailVerified: boolean;
    ip?: string;
    device?: string;
  }) {
    try {
      if (input.created) {
        await this.notify.sendAccountCreated(input.email);
        return;
      }
      await this.notify.sendLoginAlert(input.email, {
        when: new Date().toLocaleString("en-GB", { timeZone: "UTC" }) + " UTC",
        ip: input.ip,
        device: input.device,
      });
    } catch {
      /* sign-in still succeeds if mail is delayed */
    }
  }

  private async deliverVerification(email: string) {
    this.requireAdmin();
    const link = await generateFirebaseActionLink({
      requestType: "VERIFY_EMAIL",
      email,
      continueUrl: AUTH_ACTION.url,
    });
    const sent = await this.notify.sendVerification(email, link);
    if (!sent.queued) {
      throw new ServiceUnavailableException("Could not send the verification email");
    }
  }

  private requireAdmin() {
    if (!firebaseAdminCredentialsConfigured()) {
      throw new ServiceUnavailableException(
        "Branded auth email needs Firebase Admin credentials on this API.",
      );
    }
  }
}
