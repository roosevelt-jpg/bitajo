import { SetMetadata } from "@nestjs/common";
import type { StaffRoleName } from "./ops-roles";

export const OPS_ROLES_KEY = "ops_roles";

/** Minimum staff role required for the handler (hierarchical). */
export const RequireOpsRoles = (...roles: StaffRoleName[]) =>
  SetMetadata(OPS_ROLES_KEY, roles);
