import Constants from "expo-constants";

/** Semver compare: true when installed is below minSupported. */
export function needsForceUpdate(
  minSupported: string,
  installed = Constants.expoConfig?.version ?? "1.0.0",
): boolean {
  const parse = (v: string) => v.split(".").map((n) => Number(n) || 0);
  const a = parse(minSupported);
  const b = parse(installed);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x > y) return true;
    if (x < y) return false;
  }
  return false;
}

export function installedAppVersion(): string {
  return Constants.expoConfig?.version ?? "1.0.0";
}
