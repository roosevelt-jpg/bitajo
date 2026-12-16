import { ForbiddenException } from "@nestjs/common";

/** Soft money-rail gate — L1+ required for mutating money after onboarding.
 *  Staff accounts (any StaffRole) bypass KYC limits for ops / testing. */
export function assertKycAtLeast(
  kycTier: string,
  min: "L1" | "L2" = "L1",
  action = "this action",
  staffRole?: string | null,
) {
  if (staffRole) return;
  const rank: Record<string, number> = { L0: 0, L1: 1, L2: 2 };
  const have = rank[kycTier] ?? 0;
  const need = rank[min] ?? 1;
  if (have < need) {
    throw new ForbiddenException(
      `KYC ${min}+ required for ${action} (current tier ${kycTier})`,
    );
  }
}

export function isStaffKycExempt(staffRole?: string | null): boolean {
  return Boolean(staffRole);
}
