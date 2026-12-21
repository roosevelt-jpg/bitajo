/**
 * CMS RBAC mapped onto existing staff roles (no schema migration):
 * - VIEWER  → read
 * - ANALYST → content editor (drafts, media, strings, globals, collections drafts)
 * - ADMIN   → publisher (publish/schedule + legal publish + everything)
 *
 * Auth: signed-in staff JWT (ADMIN/ANALYST/VIEWER) or x-ops-key / x-cms-key.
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
  via: "staff_key" | "staff_session";
  capabilities: CmsCapability[];
};

function apiBase(): string {
  return (
    process.env.API_URL?.trim() ||
    process.env.NEXT_PUBLIC_API_URL?.trim() ||
    "http://localhost:3001"
  );
}

async function roleFromSession(req: Request): Promise<StaffRoleName | null> {
  const header = req.headers.get("authorization")?.trim();
  if (!header?.toLowerCase().startsWith("bearer ")) return null;
  try {
    const res = await fetch(`${apiBase()}/v1/ops/me`, {
      headers: { authorization: header },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { role?: unknown };
    return isStaffRole(body.role) ? body.role : null;
  } catch {
    return null;
  }
}

export async function resolveCmsActor(req: Request): Promise<CmsActor | null> {
  const key =
    req.headers.get("x-ops-key")?.trim() ||
    req.headers.get("x-cms-key")?.trim() ||
    undefined;
  const keyRole = resolveRoleFromKey(key);
  if (keyRole) {
    return {
      role: keyRole,
      via: "staff_key",
      capabilities: [...capabilitiesFor(keyRole)],
    };
  }
  const sessionRole = await roleFromSession(req);
  if (!sessionRole) return null;
  return {
    role: sessionRole,
    via: "staff_session",
    capabilities: [...capabilitiesFor(sessionRole)],
  };
}

export async function requireCmsCapability(
  req: Request,
  need: CmsCapability,
): Promise<{ actor: CmsActor } | { error: Response }> {
  const actor = await resolveCmsActor(req);
  if (!actor) {
    return {
      error: new Response(
        JSON.stringify({
          error: "Sign in with a staff account, or send a CMS staff key",
        }),
        {
          status: 401,
          headers: { "content-type": "application/json" },
        },
      ),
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
