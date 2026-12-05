import { Injectable, Logger } from "@nestjs/common";
import { Prisma } from "@bitajo/db";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async record(input: {
    actorId?: string;
    action: string;
    entityType: string;
    entityId?: string;
    metadata?: Record<string, unknown>;
    ip?: string;
  }) {
    try {
      return await this.prisma.auditEvent.create({
        data: {
          actorId: input.actorId,
          action: input.action,
          entityType: input.entityType,
          entityId: input.entityId,
          metadata: input.metadata
            ? (input.metadata as Prisma.InputJsonValue)
            : undefined,
          ip: input.ip,
        },
      });
    } catch (err) {
      this.logger.error(`Failed to write audit event: ${(err as Error).message}`);
      return null;
    }
  }
}
