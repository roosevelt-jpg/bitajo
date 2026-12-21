import { readOpsStaffKey } from "@/lib/cms/ops-key";
import { loadFreshAccessToken } from "@/lib/api";

/** Browser helper — staff session JWT, plus the ops staff key when one is saved. */
export async function cmsFetch(input: string, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers);
  if (typeof window !== "undefined") {
    const key = readOpsStaffKey();
    if (key && !headers.has("x-ops-key")) headers.set("x-ops-key", key);
    const token = await loadFreshAccessToken();
    if (token && !headers.has("authorization")) {
      headers.set("authorization", `Bearer ${token}`);
    }
  }
  if (init?.body && !headers.has("content-type") && !(init.body instanceof FormData)) {
    headers.set("content-type", "application/json");
  }
  return fetch(input, { ...init, headers });
}
