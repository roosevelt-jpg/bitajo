/** Browser helper — attaches the same ops staff key used by /ops. */
export async function cmsFetch(input: string, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers);
  if (typeof window !== "undefined") {
    const key = window.localStorage.getItem("bitajo_ops_key");
    if (key && !headers.has("x-ops-key")) headers.set("x-ops-key", key);
  }
  if (init?.body && !headers.has("content-type") && !(init.body instanceof FormData)) {
    headers.set("content-type", "application/json");
  }
  return fetch(input, { ...init, headers });
}
