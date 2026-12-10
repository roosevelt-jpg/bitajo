/**
 * CMS RBAC mapped onto existing staff roles (no schema migration):
 * - VIEWER  → read
 * - ANALYST → content editor (drafts, media, strings, globals, collections drafts)
 * - ADMIN   → publisher (publish/schedule + legal publish + everything)
 *
 * Auth: x-ops-key / x-cms-key via OPS_STAFF_KEYS or OPS_API_KEY.
 * Local/dev only: if neither env is set and NODE_ENV is not production,
 * open as ADMIN. Production always requires configured ops keys.
 */

export type StaffRoleName = "VIEWER" | "ANALYST" | "ADMIN";

export type CmsCapability =
  | "read"
  | "edit_draft"
  | "publish"
  | "edit_legal_publish"
  | "manage_media";

const RANK: Record<StaffRoleName, number> = {
  VIEWER: 1,
  ANALYST: 2,
  ADMIN: 3,
};

export function isStaffRole(value: unknown): value is StaffRoleName {
  return value === "VIEWER" || value === "ANALYST" || value === "ADMIN";
}

function parseStaffKeyMap(): Map<StaffRoleName, string> {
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
  return Boolean(process.env.OPS_API_KEY?.trim() || process.env.OPS_STAFF_KEYS?.trim());
}

/** Open CMS without keys only on non-production local/dev. */
export function allowDevOpenCms(): boolean {
  if (opsAuthConfigured()) return false;
  if (process.env.NODE_ENV === "production") return false;
  if (process.env.VERCEL_ENV === "production") return false;
  return true;
}

export function resolveRoleFromKey(provided: string | undefined): StaffRoleName | null {
  if (!provided) return null;
  for (const [role, key] of parseStaffKeyMap()) {
    if (key === provided) return role;
  }
  const legacy = process.env.OPS_API_KEY?.trim();
  if (legacy && provided === legacy) return "ADMIN";
  return null;
}

export function capabilitiesFor(role: StaffRoleName): Set<CmsCapability> {
  if (role === "ADMIN") {
    return new Set(["read", "edit_draft", "publish", "edit_legal_publish", "manage_media"]);
  }
  if (role === "ANALYST") {
    return new Set(["read", "edit_draft", "manage_media"]);
  }
  return new Set(["read"]);
}

export function cmsRoleLabel(role: StaffRoleName): string {
  if (role === "ADMIN") return "Publisher (ADMIN)";
  if (role === "ANALYST") return "Content editor (ANALYST)";
  return "Viewer";
}

export type CmsActor = {
  role: StaffRoleName;
  via: "staff_key" | "dev_open";
  capabilities: CmsCapability[];
};

export function resolveCmsActor(req: Request): CmsActor | null {
  const key =
    req.headers.get("x-ops-key")?.trim() ||
    req.headers.get("x-cms-key")?.trim() ||
    undefined;
  let role = resolveRoleFromKey(key);
  let via: CmsActor["via"] = "staff_key";
  if (!role) {
    if (allowDevOpenCms()) {
      role = "ADMIN";
      via = "dev_open";
    } else {
      return null;
    }
  }
  return {
    role,
    via,
    capabilities: [...capabilitiesFor(role)],
  };
}

export function requireCmsCapability(
  req: Request,
  need: CmsCapability,
): { actor: CmsActor } | { error: Response } {
  const actor = resolveCmsActor(req);
  if (!actor) {
    return {
      error: new Response(JSON.stringify({ error: "CMS staff key required" }), {
        status: 401,
        headers: { "content-type": "application/json" },
      }),
    };
  }
  if (!capabilitiesFor(actor.role).has(need)) {
    return {
      error: new Response(
        JSON.stringify({
          error: `Missing capability: ${need}`,
          role: actor.role,
          label: cmsRoleLabel(actor.role),
        }),
        { status: 403, headers: { "content-type": "application/json" } },
      ),
    };
  }
  return { actor };
}

export function roleAtLeast(have: StaffRoleName, need: StaffRoleName): boolean {
  return RANK[have] >= RANK[need];
}
