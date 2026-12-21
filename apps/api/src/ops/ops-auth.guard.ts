import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PrismaService } from "../prisma/prisma.service";
import { OPS_ROLES_KEY } from "./ops-roles.decorator";
import {
  isStaffRole,
  opsAuthConfigured,
  resolveRoleFromOpsKey,
  roleAtLeast,
  type StaffRoleName,
} from "./ops-roles";

export type OpsRequestUser = {
  userId?: string;
  opsRole?: StaffRoleName;
  opsAuthVia?: "staff_key" | "user_role" | "dev_open";
};

/**
 * Ops staff gate with RBAC:
 * 1. x-ops-key matching OPS_STAFF_KEYS role map or legacy OPS_API_KEY (ADMIN)
 * 2. else JWT user with User.staffRole
 * 3. if neither env key map nor OPS_API_KEY set → local/dev open (ADMIN)
 */
@Injectable()
export class OpsAuthGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
      user?: OpsRequestUser & { userId?: string; deviceId?: string };
    }>();

    const provided =
      req.headers["x-ops-key"]?.trim() ||
      req.headers["x-ops-role-key"]?.trim();

    let role: StaffRoleName | null = resolveRoleFromOpsKey(provided);
    let via: OpsRequestUser["opsAuthVia"] | undefined = role
      ? "staff_key"
      : undefined;

    if (!role && req.user?.userId) {
      const { ensureStaffPrivileges } = await import("../common/staff-bootstrap");
      const staff = await ensureStaffPrivileges(this.prisma, req.user.userId);
      if (staff?.staffRole && isStaffRole(staff.staffRole)) {
        role = staff.staffRole;
        via = "user_role";
      }
    }

    if (!role) {
      const localOpen =
        !opsAuthConfigured() &&
        process.env.NODE_ENV !== "production" &&
        !process.env.VERCEL;
      if (localOpen) {
        role = "ADMIN";
        via = "dev_open";
      } else {
        throw new UnauthorizedException(
          "Ops is limited to staff accounts",
        );
      }
    }

    req.user = { ...(req.user ?? {}), opsRole: role, opsAuthVia: via };

    const needed = this.reflector.getAllAndOverride<StaffRoleName[]>(
      OPS_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (needed?.length) {
      const ok = needed.some((n) => roleAtLeast(role!, n));
      if (!ok) {
        throw new ForbiddenException(
          `Ops role ${role} insufficient (need ${needed.join("|")}+)`,
        );
      }
    }

    return true;
  }
}
