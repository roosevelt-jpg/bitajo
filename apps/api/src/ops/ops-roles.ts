export const STAFF_ROLES = ["VIEWER", "ANALYST", "ADMIN"] as const;
export type StaffRoleName = (typeof STAFF_ROLES)[number];

const RANK: Record<StaffRoleName, number> = {
  VIEWER: 1,
  ANALYST: 2,
  ADMIN: 3,
};

export function isStaffRole(value: unknown): value is StaffRoleName {
  return typeof value === "string" && (STAFF_ROLES as readonly string[]).includes(value);
}

export function roleAtLeast(have: StaffRoleName, need: StaffRoleName): boolean {
  return RANK[have] >= RANK[need];
}

/**
 * Parse OPS_STAFF_KEYS=ADMIN:key1,ANALYST:key2,VIEWER:key3
 * Falls back: OPS_API_KEY alone ⇒ ADMIN.
 */
export function resolveRoleFromOpsKey(provided: string | undefined): StaffRoleName | null {
  if (!provided) return null;
  const map = parseStaffKeyMap();
  for (const [role, key] of map) {
    if (key === provided) return role;
  }
  const legacy = process.env.OPS_API_KEY?.trim();
  if (legacy && provided === legacy) return "ADMIN";
  return null;
}

export function parseStaffKeyMap(): Map<StaffRoleName, string> {
  const out = new Map<StaffRoleName, string>();
  const raw = process.env.OPS_STAFF_KEYS?.trim();
  if (!raw) return out;
  for (const part of raw.split(",")) {
    const idx = part.indexOf(":");
    if (idx <= 0) continue;
    const role = part.slice(0, idx).trim().toUpperCase();
    const key = part.slice(idx + 1).trim();
    if (isStaffRole(role) && key) out.set(role, key);
  }
  return out;
}

export function opsAuthConfigured(): boolean {
  return Boolean(
    process.env.OPS_API_KEY?.trim() ||
      process.env.OPS_STAFF_KEYS?.trim(),
  );
}
