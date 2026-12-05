import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import type { LaunchCountry } from "@bitajo/shared";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../common/audit/audit.service";

@Injectable()
export class SupportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(input: { userId: string; subject: string; body: string }) {
    if (input.subject.trim().length < 3) {
      throw new BadRequestException("Subject too short");
    }
    if (input.body.trim().length < 10) {
      throw new BadRequestException("Please add more detail");
    }
    const user = await this.prisma.user.findUnique({ where: { id: input.userId } });
    if (!user) throw new NotFoundException("User not found");

    const ticket = await this.prisma.supportTicket.create({
      data: {
        userId: input.userId,
        countryCode: user.countryCode,
        subject: input.subject.trim(),
        body: input.body.trim(),
      },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "support.ticket_created",
      entityType: "support_ticket",
      entityId: ticket.id,
      metadata: { countryCode: user.countryCode as LaunchCountry },
    });

    return { ticket: this.serialize(ticket) };
  }

  async list(userId: string) {
    const tickets = await this.prisma.supportTicket.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return { items: tickets.map((t) => this.serialize(t)) };
  }

  private serialize(t: {
    id: string;
    subject: string;
    body: string;
    status: string;
    countryCode: string;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: t.id,
      subject: t.subject,
      body: t.body,
      status: t.status,
      countryCode: t.countryCode,
      createdAt: t.createdAt.toISOString(),
      updatedAt: t.updatedAt.toISOString(),
    };
  }
}
