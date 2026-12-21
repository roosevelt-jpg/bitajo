import type { KycTier, StaffRole } from "@bitajo/db";
import type { PrismaService } from "../prisma/prisma.service";

export function staffAdminEmails(): Set<string> {
  const raw = process.env.STAFF_ADMIN_EMAILS?.trim() ?? "";
  return new Set(
    raw
      .split(",")
      .map((part) => part.trim().toLowerCase())
      .filter(Boolean),
  );
}

/** Staff accounts skip consumer KYC limits. Listed admin emails always keep ADMIN. */
export async function ensureStaffPrivileges(
  prisma: PrismaService,
  userId: string,
): Promise<{ staffRole: StaffRole | null; kycTier: KycTier; email: string } | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, staffRole: true, kycTier: true },
  });
  if (!user) return null;
  const listed = staffAdminEmails().has(user.email.toLowerCase());
  const staffRole: StaffRole | null = listed ? "ADMIN" : user.staffRole;
  if (!staffRole) {
    return { staffRole: user.staffRole, kycTier: user.kycTier, email: user.email };
  }
  if (user.staffRole === staffRole && user.kycTier === "L2") {
    return { staffRole, kycTier: "L2", email: user.email };
  }
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { staffRole, kycTier: "L2" },
    select: { staffRole: true, kycTier: true, email: true },
  });
  return updated;
}
