import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export type CmsAuditEvent = {
  id: string;
  at: string;
  actorRole: string;
  via: string;
  action: string;
  entityType: string;
  entityId?: string;
  detail?: Record<string, unknown>;
};

const DATA_DIR = path.join(process.cwd(), ".data", "cms");
const STORE_PATH = path.join(DATA_DIR, "audit.json");

export function appendCmsAudit(event: Omit<CmsAuditEvent, "id" | "at">) {
  mkdirSync(DATA_DIR, { recursive: true });
  let items: CmsAuditEvent[] = [];
  try {
    if (existsSync(STORE_PATH)) {
      items = JSON.parse(readFileSync(STORE_PATH, "utf8")) as CmsAuditEvent[];
    }
  } catch {
    items = [];
  }
  const row: CmsAuditEvent = {
    id: `cms_${Date.now().toString(36)}`,
    at: new Date().toISOString(),
    ...event,
  };
  items.unshift(row);
  writeFileSync(STORE_PATH, JSON.stringify(items.slice(0, 200), null, 2), "utf8");
  return row;
}

export function listCmsAudit(limit = 50): CmsAuditEvent[] {
  try {
    if (!existsSync(STORE_PATH)) return [];
    const items = JSON.parse(readFileSync(STORE_PATH, "utf8")) as CmsAuditEvent[];
    return items.slice(0, limit);
  } catch {
    return [];
  }
}
