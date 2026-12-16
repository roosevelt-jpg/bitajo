import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { createHash, randomBytes, randomInt } from "node:crypto";
import { isWorldCountryCode } from "@bitajo/shared";
import { PrismaService } from "../prisma/prisma.service";
import { PaymentsService } from "../payments/payments.service";
import { SupportService } from "../support/support.service";
import { NotifyService } from "../common/notify/notify.service";
import { AuditService } from "../common/audit/audit.service";

const MAX_AVATAR_CHARS = 400_000;

@Injectable()
export class AccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly payments: PaymentsService,
    private readonly support: SupportService,
    private readonly notify: NotifyService,
    private readonly audit: AuditService,
  ) {}

  async profile(userId: string) {
    let user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        avatarData: true,
        staffRole: true,
        handle: true,
        phone: true,
        countryCode: true,
        kycTier: true,
      },
    });
    if (!user) throw new NotFoundException("Account not found");
    // Staff accounts are never held at consumer L0/L1 limits.
    if (user.staffRole && user.kycTier !== "L2") {
      user = await this.prisma.user.update({
        where: { id: userId },
        data: { kycTier: "L2" },
        select: {
          id: true,
          email: true,
          avatarData: true,
          staffRole: true,
          handle: true,
          phone: true,
          countryCode: true,
          kycTier: true,
        },
      });
    }
    const openChange = await this.prisma.countryChangeRequest.findFirst({
      where: {
        userId,
        status: { in: ["PENDING_VERIFICATION", "READY"] },
      },
      orderBy: { createdAt: "desc" },
    });
    return {
      userId: user.id,
      email: user.email,
      avatarData: user.avatarData,
      staffRole: user.staffRole,
      handle: user.handle,
      phone: user.phone,
      countryCode: user.countryCode,
      kycTier: user.kycTier,
      countryChange: openChange ? this.serializeCountryChange(openChange) : null,
    };
  }

  async setHandle(userId: string, handle: string) {
    const cleaned = handle.trim().toLowerCase().replace(/^@/, "");
    if (!/^[a-z0-9_]{3,24}$/.test(cleaned)) {
      throw new BadRequestException(
        "Handle must be 3–24 characters: letters, numbers, underscore",
      );
    }
    const taken = await this.prisma.user.findFirst({
      where: { handle: cleaned, NOT: { id: userId } },
      select: { id: true },
    });
    if (taken) throw new BadRequestException("That @handle is taken");
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { handle: cleaned },
      select: { handle: true },
    });
    return { handle: user.handle };
  }

  async saveAvatar(userId: string, avatarData: string) {
    if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(avatarData)) {
      throw new BadRequestException("Choose a JPEG, PNG, or WebP photo");
    }
    if (avatarData.length > MAX_AVATAR_CHARS) {
      throw new BadRequestException("That photo is too large. Choose a smaller image.");
    }
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { avatarData },
      select: { avatarData: true },
    });
    return { avatarData: user.avatarData };
  }

  async notifications(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { notificationReadAt: true },
    });
    if (!user) throw new NotFoundException("Account not found");
    const [history, tickets] = await Promise.all([
      this.payments.listHistory(userId),
      this.support.list(userId),
    ]);
    const readAt = user.notificationReadAt?.getTime() ?? 0;
    const items = [
      ...history.items.map((item) => ({
        id: `tx:${item.id}`,
        title: `${item.type} ${item.status}`.replace(/_/g, " "),
        detail: `${item.assetCode} · ${new Date(item.createdAt).toLocaleString()}`,
        href: "/history",
        createdAt: item.createdAt.toISOString(),
        read: item.createdAt.getTime() <= readAt,
      })),
      ...tickets.items.map((ticket) => ({
        id: `ticket:${ticket.id}`,
        title: ticket.subject,
        detail: `Support · ${ticket.status}`,
        href: "/support",
        createdAt: ticket.updatedAt,
        read: new Date(ticket.updatedAt).getTime() <= readAt,
      })),
    ]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 30);
    return { unread: items.filter((item) => !item.read).length, items };
  }

  async markRead(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) throw new NotFoundException("Account not found");
    await this.prisma.user.update({
      where: { id: userId },
      data: { notificationReadAt: new Date() },
    });
    return { unread: 0 };
  }

  async startCountryChange(input: { userId: string; toCountry: string }) {
    const user = await this.prisma.user.findUnique({ where: { id: input.userId } });
    if (!user) throw new NotFoundException("Account not found");
    const toCountry = input.toCountry.trim().toUpperCase();
    if (!isWorldCountryCode(toCountry)) {
      throw new BadRequestException("Unsupported country");
    }
    if (toCountry === user.countryCode) {
      throw new BadRequestException("Already registered in that country");
    }

    await this.prisma.countryChangeRequest.updateMany({
      where: {
        userId: input.userId,
        status: { in: ["PENDING_VERIFICATION", "READY"] },
      },
      data: { status: "CANCELLED" },
    });

    // Force device re-registration on next login.
    await this.prisma.device.updateMany({
      where: { userId: input.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await this.prisma.session.updateMany({
      where: { userId: input.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    const emailToken = randomBytes(24).toString("hex");
    const phoneOtp = String(randomInt(100000, 999999));
    const req = await this.prisma.countryChangeRequest.create({
      data: {
        userId: input.userId,
        fromCountry: user.countryCode,
        toCountry,
        status: "PENDING_VERIFICATION",
        emailTokenHash: this.hash(emailToken),
        emailTokenExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
        phoneOtpHash: this.hash(phoneOtp),
        phoneOtpExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });

    await this.notify.sendActivity({
      to: user.email,
      kind: "security",
      subject: "Confirm your Sawa country change",
      html: this.notify.brandedShell({
        headline: "Confirm country change",
        bodyHtml: `<p>You started moving your Sawa home country from <b>${user.countryCode}</b> to <b>${toCountry}</b>.</p>
<p>Confirm email with this code:</p><p style="font-size:22px;font-weight:800;letter-spacing:0.12em">${emailToken.slice(0, 8).toUpperCase()}</p>
<p>Full token (paste in Settings): <code>${emailToken}</code></p>
<p>Phone OTP was also issued to ${user.phone}. Devices were signed out — re-register your device after verification.</p>`,
        ctaLabel: "Open Settings",
        ctaHref: "https://sawamoney.com/security",
      }),
    });

    await this.audit.record({
      actorId: input.userId,
      action: "account.country_change.start",
      entityType: "country_change",
      entityId: req.id,
      metadata: { from: user.countryCode, to: toCountry },
    });

    return {
      request: this.serializeCountryChange(req),
      /** Returned once so SMS-less environments can complete phone check. */
      phoneOtpPreview: process.env.NODE_ENV === "production" ? undefined : phoneOtp,
      message:
        "Email + phone + face + new device required. All existing devices were revoked.",
    };
  }

  async confirmCountryEmail(input: { userId: string; requestId: string; token: string }) {
    const req = await this.requireOpenChange(input.userId, input.requestId);
    if (!req.emailTokenHash || !req.emailTokenExpiresAt) {
      throw new BadRequestException("Email challenge missing");
    }
    if (req.emailTokenExpiresAt.getTime() < Date.now()) {
      throw new BadRequestException("Email token expired — restart country change");
    }
    if (this.hash(input.token.trim()) !== req.emailTokenHash) {
      throw new BadRequestException("Invalid email token");
    }
    const updated = await this.prisma.countryChangeRequest.update({
      where: { id: req.id },
      data: { emailVerifiedAt: new Date() },
    });
    return { request: await this.refreshReady(updated.id) };
  }

  async confirmCountryPhone(input: { userId: string; requestId: string; otp: string }) {
    const req = await this.requireOpenChange(input.userId, input.requestId);
    if (!req.phoneOtpHash || !req.phoneOtpExpiresAt) {
      throw new BadRequestException("Phone challenge missing");
    }
    if (req.phoneOtpExpiresAt.getTime() < Date.now()) {
      throw new BadRequestException("Phone OTP expired — restart country change");
    }
    if (this.hash(input.otp.trim()) !== req.phoneOtpHash) {
      throw new BadRequestException("Invalid phone OTP");
    }
    const updated = await this.prisma.countryChangeRequest.update({
      where: { id: req.id },
      data: { phoneVerifiedAt: new Date() },
    });
    return { request: await this.refreshReady(updated.id) };
  }

  async confirmCountryFace(input: {
    userId: string;
    requestId: string;
    storageKey: string;
  }) {
    const req = await this.requireOpenChange(input.userId, input.requestId);
    if (!input.storageKey.trim()) {
      throw new BadRequestException("Face capture required");
    }
    const updated = await this.prisma.countryChangeRequest.update({
      where: { id: req.id },
      data: {
        faceVerifiedAt: new Date(),
        faceStorageKey: input.storageKey.trim(),
      },
    });
    return { request: await this.refreshReady(updated.id) };
  }

  async confirmCountryDevice(input: {
    userId: string;
    requestId: string;
    deviceFingerprint: string;
    platform?: string;
  }) {
    const req = await this.requireOpenChange(input.userId, input.requestId);
    const fp = input.deviceFingerprint.trim();
    if (fp.length < 8) throw new BadRequestException("Device fingerprint required");

    await this.prisma.device.upsert({
      where: { userId_fingerprint: { userId: input.userId, fingerprint: fp } },
      create: {
        userId: input.userId,
        fingerprint: fp,
        platform: input.platform ?? "web",
        label: "Re-registered after country change",
      },
      update: {
        revokedAt: null,
        lastSeenAt: new Date(),
        platform: input.platform ?? "web",
        label: "Re-registered after country change",
      },
    });

    const updated = await this.prisma.countryChangeRequest.update({
      where: { id: req.id },
      data: {
        deviceReregisteredAt: new Date(),
        newDeviceFingerprint: fp,
      },
    });
    return { request: await this.refreshReady(updated.id) };
  }

  async applyCountryChange(input: { userId: string; requestId: string }) {
    const req = await this.requireOpenChange(input.userId, input.requestId);
    if (req.status !== "READY") {
      throw new BadRequestException(
        "Finish email, phone, face, and device checks first",
      );
    }
    await this.prisma.user.update({
      where: { id: input.userId },
      data: { countryCode: req.toCountry, kycTier: "L0" },
    });
    // Open a fresh KYC case for the new country.
    await this.prisma.kycCase.create({
      data: {
        userId: input.userId,
        countryCode: req.toCountry,
        tierTarget: "L1",
        status: "NOT_STARTED",
      },
    });
    const updated = await this.prisma.countryChangeRequest.update({
      where: { id: req.id },
      data: { status: "APPLIED" },
    });
    await this.audit.record({
      actorId: input.userId,
      action: "account.country_change.apply",
      entityType: "country_change",
      entityId: req.id,
      metadata: { to: req.toCountry },
    });
    return {
      request: this.serializeCountryChange(updated),
      countryCode: req.toCountry,
      message: "Country updated. Complete KYC for the new market to restore limits.",
    };
  }

  private async requireOpenChange(userId: string, requestId: string) {
    const req = await this.prisma.countryChangeRequest.findFirst({
      where: {
        id: requestId,
        userId,
        status: { in: ["PENDING_VERIFICATION", "READY"] },
      },
    });
    if (!req) throw new NotFoundException("Country change request not found");
    return req;
  }

  private async refreshReady(requestId: string) {
    const req = await this.prisma.countryChangeRequest.findUniqueOrThrow({
      where: { id: requestId },
    });
    const complete = Boolean(
      req.emailVerifiedAt &&
        req.phoneVerifiedAt &&
        req.faceVerifiedAt &&
        req.deviceReregisteredAt,
    );
    if (complete && req.status === "PENDING_VERIFICATION") {
      return this.serializeCountryChange(
        await this.prisma.countryChangeRequest.update({
          where: { id: requestId },
          data: { status: "READY" },
        }),
      );
    }
    return this.serializeCountryChange(req);
  }

  private hash(value: string) {
    return createHash("sha256").update(value).digest("hex");
  }

  private serializeCountryChange(r: {
    id: string;
    fromCountry: string;
    toCountry: string;
    status: string;
    emailVerifiedAt: Date | null;
    phoneVerifiedAt: Date | null;
    faceVerifiedAt: Date | null;
    deviceReregisteredAt: Date | null;
    createdAt: Date;
  }) {
    return {
      id: r.id,
      fromCountry: r.fromCountry,
      toCountry: r.toCountry,
      status: r.status,
      checks: {
        email: Boolean(r.emailVerifiedAt),
        phone: Boolean(r.phoneVerifiedAt),
        face: Boolean(r.faceVerifiedAt),
        device: Boolean(r.deviceReregisteredAt),
      },
      createdAt: r.createdAt,
    };
  }
}
