import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), ".data", "cms");
const STORE_PATH = path.join(DATA_DIR, "strings.json");

export type StringOverrides = Record<string, string>;

export function readStringOverrides(): StringOverrides {
  try {
    if (!existsSync(STORE_PATH)) return {};
    const parsed = JSON.parse(readFileSync(STORE_PATH, "utf8")) as StringOverrides;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function writeStringOverrides(overrides: StringOverrides): StringOverrides {
  mkdirSync(DATA_DIR, { recursive: true });
  // Drop empty / identical-to-nothing keys cleaned by caller
  writeFileSync(STORE_PATH, JSON.stringify(overrides, null, 2), "utf8");
  return overrides;
}
