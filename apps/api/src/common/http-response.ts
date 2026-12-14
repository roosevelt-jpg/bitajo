/** Narrow fetch result for builds whose Response type omits these fields. */
export type HttpResponse = {
  ok: boolean;
  status: number;
  text(): Promise<string>;
  json(): Promise<unknown>;
};

export function asHttpResponse(res: unknown): HttpResponse {
  const raw = res as {
    ok?: boolean;
    status?: number;
    text?: () => Promise<string>;
    json?: () => Promise<unknown>;
  };
  const status = typeof raw.status === "number" ? raw.status : 0;
  return {
    ok: typeof raw.ok === "boolean" ? raw.ok : status >= 200 && status < 300,
    status,
    text: () => (raw.text ? raw.text() : Promise.resolve("")),
    json: () => (raw.json ? raw.json() : Promise.resolve(null)),
  };
}
