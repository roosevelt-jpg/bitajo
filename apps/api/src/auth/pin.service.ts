import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../common/audit/audit.service";

const PIN_RE = /^\d{6}$/;

@Injectable()
export class PinService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async setPin(userId: string, pin: string) {
    if (!PIN_RE.test(pin)) {
      throw new BadRequestException("Transaction PIN must be exactly 6 digits");
    }
    const pinHash = await bcrypt.hash(pin, 12);
    await this.prisma.user.update({
      where: { id: userId },
      data: { pinHash },
    });
    await this.audit.record({
      actorId: userId,
      action: "auth.pin_set",
      entityType: "user",
      entityId: userId,
    });
    return { set: true };
  }

  async hasPin(userId: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { pinHash: true },
    });
    return Boolean(user?.pinHash);
  }

  /** Require a valid txn PIN for high-risk money moves. */
  async assertPin(userId: string, pin: string | undefined) {
    if (!pin || !PIN_RE.test(pin)) {
      throw new UnauthorizedException("Transaction PIN required");
    }
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.pinHash) {
      throw new BadRequestException("Set a transaction PIN in Security first");
    }
    const ok = await bcrypt.compare(pin, user.pinHash);
    if (!ok) {
      await this.audit.record({
        actorId: userId,
        action: "auth.pin_failed",
        entityType: "user",
        entityId: userId,
      });
      throw new UnauthorizedException("Invalid transaction PIN");
    }
  }
}
