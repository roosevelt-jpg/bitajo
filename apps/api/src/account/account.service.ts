import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { PaymentsService } from "../payments/payments.service";
import { SupportService } from "../support/support.service";

const MAX_AVATAR_CHARS = 400_000;

@Injectable()
export class AccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly payments: PaymentsService,
    private readonly support: SupportService,
  ) {}

  async profile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        avatarData: true,
        staffRole: true,
        handle: true,
        phone: true,
      },
    });
    if (!user) throw new NotFoundException("Account not found");
    return {
      userId: user.id,
      email: user.email,
      avatarData: user.avatarData,
      staffRole: user.staffRole,
      handle: user.handle,
      phone: user.phone,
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
}
