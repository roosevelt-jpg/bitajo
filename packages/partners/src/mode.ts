/** Resolve partner mode: per-rail override wins, else PARTNERS_MODE, else live. */
export type PartnerMode = "mock" | "live";

export function resolvePartnerMode(
  perRailEnv?: string,
  fallback: PartnerMode = "live",
): PartnerMode {
  const global = (process.env.PARTNERS_MODE ?? "").trim().toLowerCase();
  const rail = (perRailEnv ?? "").trim().toLowerCase();
  const raw = rail || global || fallback;
  // Only an explicit "mock" opts into mock adapters. Anything else is live
  // (fail-closed when keys or providers are missing — never silent mock).
  if (raw === "mock") return "mock";
  return "live";
}
