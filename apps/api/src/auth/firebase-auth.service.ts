import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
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

const AUTH_ACTION = {
  url: "https://sawamoney.com/auth/callback",
  handleCodeInApp: false,
};

@Injectable()
export class FirebaseAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly flags: FeatureFlagsService,
    private readonly notify: NotifyService,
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
      const msg = err instanceof Error ? err.message : "Invalid Firebase ID token";
      throw new UnauthorizedException(msg);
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
    deviceFingerprint: string;
    platform?: string;
    ip?: string;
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

      const homeFiat = HOME_FIAT[country];
      user = await this.prisma.user.create({
        data: {
          email,
          phone: input.phone,
          passwordHash: null,
          firebaseUid: claims.sub,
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
      let device = user.devices.find(
        (d) => d.fingerprint === input.deviceFingerprint && !d.revokedAt,
      );
      if (!device) {
        device = await this.prisma.device.create({
          data: {
            userId: user.id,
            fingerprint: input.deviceFingerprint,
            platform: input.platform,
            label: "Firebase device",
          },
        });
      } else {
        await this.prisma.device.update({
          where: { id: device.id },
          data: { lastSeenAt: new Date() },
        });
      }

      await this.audit.record({
        actorId: user.id,
        action: "auth.firebase_ensure",
        entityType: "user",
        entityId: user.id,
        metadata: { firebaseUid: claims.sub },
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
