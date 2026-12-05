/** Resolve partner mode: per-rail override wins, else PARTNERS_MODE, else mock. */
export type PartnerMode = "mock" | "live";

export function resolvePartnerMode(
  perRailEnv?: string,
  fallback: PartnerMode = "mock",
): PartnerMode {
  const global = (process.env.PARTNERS_MODE ?? "").trim().toLowerCase();
  const rail = (perRailEnv ?? "").trim().toLowerCase();
  const raw = rail || global || fallback;
  if (raw === "live") return "live";
  return "mock";
}
