/** Session-only staff key — never persist ops secrets in localStorage. */
const OPS_KEY = "bitajo_ops_key";

export function readOpsStaffKey(): string {
  if (typeof window === "undefined") return "";
  try {
    window.localStorage.removeItem(OPS_KEY);
  } catch {
    /* ignore */
  }
  try {
    return window.sessionStorage.getItem(OPS_KEY) ?? "";
  } catch {
    return "";
  }
}

export function writeOpsStaffKey(value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(OPS_KEY);
  } catch {
    /* ignore */
  }
  try {
    if (value) window.sessionStorage.setItem(OPS_KEY, value);
    else window.sessionStorage.removeItem(OPS_KEY);
  } catch {
    /* ignore */
  }
}
