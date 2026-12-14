import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcryptjs";
import { authenticator } from "otplib";
import {
  HOME_FIAT,
  isLaunchCountry,
  isWorldE164,
  type LaunchCountry,
} from "@bitajo/shared";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../common/audit/audit.service";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import { NotifyService } from "../common/notify/notify.service";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly audit: AuditService,
    private readonly flags: FeatureFlagsService,
    private readonly notify: NotifyService,
  ) {}

  async signup(input: {
    email: string;
    phone: string;
    password: string;
    countryCode: string;
    deviceFingerprint: string;
    platform?: string;
  }) {
    await this.flags.assertEnabled("auth.signup");
    if (!isLaunchCountry(input.countryCode)) {
      throw new BadRequestException("Country must be NG or GH");
    }
    const country = input.countryCode as LaunchCountry;
    if (!isWorldE164(input.phone)) {
      throw new BadRequestException(
        "Phone must be a world E.164 number (e.g. +14155552671)",
      );
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    const homeFiat = HOME_FIAT[country];

    const user = await this.prisma.user.create({
      data: {
        email: input.email.toLowerCase(),
        phone: input.phone,
        passwordHash,
        countryCode: country,
        devices: {
          create: {
            fingerprint: input.deviceFingerprint,
            platform: input.platform,
            label: "Primary device",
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
              code: `user:${input.email.toLowerCase()}:${homeFiat}`,
              name: `User ${homeFiat} liability`,
              assetCode: homeFiat,
              accountType: "USER_LIABILITY",
            },
            {
              code: `user:${input.email.toLowerCase()}:USD`,
              name: "User USD liability",
              assetCode: "USD",
              accountType: "USER_LIABILITY",
            },
            {
              code: `user:${input.email.toLowerCase()}:BTC`,
              name: "User BTC liability",
              assetCode: "BTC",
              accountType: "USER_LIABILITY",
            },
            {
              code: `user:${input.email.toLowerCase()}:ETH`,
              name: "User ETH liability",
              assetCode: "ETH",
              accountType: "USER_LIABILITY",
            },
            {
              code: `user:${input.email.toLowerCase()}:USDT`,
              name: "User USDT liability",
              assetCode: "USDT",
              accountType: "USER_LIABILITY",
            },
            {
              code: `user:${input.email.toLowerCase()}:USDC`,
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
      action: "auth.signup",
      entityType: "user",
      entityId: user.id,
      metadata: { countryCode: country },
    });

    return this.issueSession(user.id, user.devices[0]?.id);
  }

  async login(input: {
    email: string;
    password: string;
    deviceFingerprint: string;
    totpCode?: string;
    ip?: string;
    userAgent?: string;
  }) {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
      include: { devices: true },
    });
    if (!user) throw new UnauthorizedException("Invalid credentials");

    if (!user.passwordHash) {
      throw new UnauthorizedException(
        "This account uses Supabase Auth — sign in via the web client",
      );
    }

    const ok = await bcrypt.compare(input.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException("Invalid credentials");

    let device = user.devices.find(
      (d) => d.fingerprint === input.deviceFingerprint && !d.revokedAt,
    );
    const isNewDevice = !device;

    const lastSession = device
      ? await this.prisma.session.findFirst({
          where: { userId: user.id, deviceId: device.id },
          orderBy: { createdAt: "desc" },
        })
      : null;
    const previousIp = lastSession?.ip ?? undefined;
    const ipChanged = Boolean(
      input.ip && previousIp && previousIp !== input.ip,
    );

    // New device always requires TOTP step-up when MFA enrolled; otherwise reject until MFA set.
    // IP change on a known device also requires step-up when MFA is enabled.
    if (isNewDevice) {
      if (!user.totpEnabled || !user.totpSecret) {
        throw new UnauthorizedException(
          "New device detected — enable TOTP MFA before signing in from a new device",
        );
      }
      if (!input.totpCode) {
        throw new UnauthorizedException("New device — TOTP step-up required");
      }
      if (!authenticator.check(input.totpCode, user.totpSecret)) {
        throw new UnauthorizedException("Invalid TOTP");
      }
    } else if (ipChanged && user.totpEnabled) {
      if (!input.totpCode || !user.totpSecret) {
        throw new UnauthorizedException("IP change — TOTP step-up required");
      }
      if (!authenticator.check(input.totpCode, user.totpSecret)) {
        throw new UnauthorizedException("Invalid TOTP");
      }
    } else if (user.totpEnabled) {
      if (!input.totpCode || !user.totpSecret) {
        throw new UnauthorizedException("TOTP required");
      }
      const valid = authenticator.check(input.totpCode, user.totpSecret);
      if (!valid) throw new UnauthorizedException("Invalid TOTP");
    }

    if (!device) {
      device = await this.prisma.device.create({
        data: {
          userId: user.id,
          fingerprint: input.deviceFingerprint,
          label: "New device (step-up verified)",
          platform: input.userAgent?.slice(0, 120),
        },
      });
      await this.audit.record({
        actorId: user.id,
        action: "auth.new_device",
        entityType: "device",
        entityId: device.id,
        metadata: { stepUp: "totp", ip: input.ip },
        ip: input.ip,
      });
      await this.notify.sendActivity({
        to: user.email,
        kind: "new_device",
        subject: "New device signed in to BITAJO",
        html: this.notify.brandedShell({
          headline: "New device detected",
          bodyHtml: `<p>A new device just accessed your account.</p>
            <ul><li><b>When:</b> ${new Date().toLocaleString()}</li>
            ${input.ip ? `<li><b>IP:</b> ${input.ip}</li>` : ""}
            ${input.userAgent ? `<li><b>Client:</b> ${input.userAgent.slice(0, 80)}</li>` : ""}</ul>
            <p>If this wasn’t you, secure your account now.</p>`,
          ctaLabel: "Review security",
          ctaHref: "https://bitajo.com/security",
        }),
      });
    } else {
      await this.prisma.device.update({
        where: { id: device.id },
        data: { lastSeenAt: new Date() },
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
        subject: "Unusual IP on your BITAJO account",
        html: this.notify.brandedShell({
          headline: "Sign-in from a new location",
          bodyHtml: `<p>Your device signed in from a new IP.</p>
            <ul><li><b>When:</b> ${new Date().toLocaleString()}</li>
            <li><b>New IP:</b> ${input.ip}</li>
            <li><b>Previous IP:</b> ${previousIp}</li></ul>`,
          ctaLabel: "Confirm it’s me",
          ctaHref: "https://bitajo.com/security",
        }),
      });
    }

    await this.audit.record({
      actorId: user.id,
      action: "auth.login",
      entityType: "user",
      entityId: user.id,
      metadata: { newDevice: isNewDevice, ipChanged, ip: input.ip },
      ip: input.ip,
    });

    await this.notify.sendActivity({
      to: user.email,
      kind: "login",
      subject: "BITAJO sign-in alert",
      html: this.notify.brandedShell({
        headline: "Successful sign-in",
        bodyHtml: `<p>We recorded a successful sign-in to your BITAJO account.</p>
          <ul><li><b>When:</b> ${new Date().toLocaleString()}</li>
          ${input.ip ? `<li><b>IP:</b> ${input.ip}</li>` : ""}</ul>`,
        ctaLabel: "Security settings",
        ctaHref: "https://bitajo.com/security",
      }),
    });

    const session = await this.issueSession(user.id, device.id, {
      ip: input.ip,
      userAgent: input.userAgent,
    });
    return {
      ...session,
      newDevice: isNewDevice,
      ipChanged,
      withdrawCoolDownHours: isNewDevice ? 24 : 0,
    };
  }

  /** Placeholder MFA enroll — stores plaintext secret only in local/dev; encrypt via KMS in prod. */
  async enrollTotp(userId: string) {
    const secret = authenticator.generateSecret();
    await this.prisma.user.update({
      where: { id: userId },
      data: { totpSecret: secret, totpEnabled: false },
    });
    const otpauth = authenticator.keyuri(userId, "Bitajo", secret);
    return { secret, otpauth, note: "Confirm with /auth/totp/confirm before enabling" };
  }

  async confirmTotp(userId: string, code: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.totpSecret) throw new BadRequestException("Enroll TOTP first");
    if (!authenticator.check(code, user.totpSecret)) {
      throw new UnauthorizedException("Invalid TOTP");
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: { totpEnabled: true },
    });
    await this.audit.record({
      actorId: userId,
      action: "auth.totp_enabled",
      entityType: "user",
      entityId: userId,
    });
    return { enabled: true };
  }

  async refresh(refreshToken: string) {
    const sessions = await this.prisma.session.findMany({
      where: { revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    let matched: (typeof sessions)[number] | null = null;
    for (const s of sessions) {
      if (await bcrypt.compare(refreshToken, s.refreshTokenHash)) {
        matched = s;
        break;
      }
    }
    if (!matched) throw new UnauthorizedException("Invalid refresh token");

    await this.prisma.session.update({
      where: { id: matched.id },
      data: { revokedAt: new Date() },
    });
    return this.issueSession(matched.userId, matched.deviceId ?? undefined);
  }

  async revoke(userId: string, refreshToken: string) {
    const sessions = await this.prisma.session.findMany({
      where: { userId, revokedAt: null },
    });
    for (const s of sessions) {
      if (await bcrypt.compare(refreshToken, s.refreshTokenHash)) {
        await this.prisma.session.update({
          where: { id: s.id },
          data: { revokedAt: new Date() },
        });
        await this.audit.record({
          actorId: userId,
          action: "auth.logout",
          entityType: "session",
          entityId: s.id,
        });
        return { revoked: true };
      }
    }
    return { revoked: false };
  }

  private async issueSession(
    userId: string,
    deviceId?: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const accessToken = await this.jwt.signAsync({ sub: userId, deviceId });
    const refreshRaw = `${userId}.${Date.now()}.${Math.random().toString(36).slice(2)}`;
    const refreshTokenHash = await bcrypt.hash(refreshRaw, 10);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.prisma.session.create({
      data: {
        userId,
        deviceId,
        refreshTokenHash,
        expiresAt,
        ip: meta?.ip,
        userAgent: meta?.userAgent?.slice(0, 255),
      },
    });
    return { accessToken, refreshToken: refreshRaw, expiresAt };
  }
}
