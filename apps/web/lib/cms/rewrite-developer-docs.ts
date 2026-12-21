const OLD_DOCS_HREF = "/api/developers/endpoints";
const NEW_DOCS_HREF = "/developers";

function rewriteString(value: string): string {
  return value
    .replaceAll(OLD_DOCS_HREF, NEW_DOCS_HREF)
    .replaceAll("Browse endpoints JSON", "Browse API docs")
    .replaceAll("Endpoints JSON", "API docs");
}

/** Point persisted CMS chrome and business copy at the designed docs pages. */
export function rewriteDeveloperDocsCopy<T>(value: T): T {
  if (typeof value === "string") return rewriteString(value) as T;
  if (Array.isArray(value)) {
    return value.map((item) => rewriteDeveloperDocsCopy(item)) as T;
  }
  if (value && typeof value === "object") {
    const next: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      next[key] = rewriteDeveloperDocsCopy(child);
    }
    return next as T;
  }
  return value;
}
