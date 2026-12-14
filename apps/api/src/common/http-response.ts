/** Narrow fetch result for builds whose Response type omits these fields. */
export type HttpResponse = {
  ok: boolean;
  status: number;
  text(): Promise<string>;
  json(): Promise<unknown>;
};

export function asHttpResponse(res: unknown): HttpResponse {
  return res as HttpResponse;
}
