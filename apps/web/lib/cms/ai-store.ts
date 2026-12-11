import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export type AiMode = "mock" | "live" | "off";

export type AiConfig = {
  mode: AiMode;
  /** When live, reads OPENAI_API_KEY from env — never invent secrets. */
  monitorEnabled: boolean;
  suggestRates: boolean;
  suggestGiftCards: boolean;
  updatedAt: string;
};

const STORE_DIR = join(process.cwd(), ".data", "cms");
const STORE_PATH = join(STORE_DIR, "ai-config.json");

function defaults(): AiConfig {
  return {
    mode: "mock",
    monitorEnabled: true,
    suggestRates: true,
    suggestGiftCards: true,
    updatedAt: new Date().toISOString(),
  };
}

export function readAiConfig(): AiConfig {
  try {
    if (!existsSync(STORE_PATH)) return defaults();
    const parsed = JSON.parse(readFileSync(STORE_PATH, "utf8")) as Partial<AiConfig>;
    const base = defaults();
    return {
      ...base,
      ...parsed,
      mode: parsed.mode === "live" || parsed.mode === "off" ? parsed.mode : "mock",
      monitorEnabled: parsed.monitorEnabled !== false,
      suggestRates: parsed.suggestRates !== false,
      suggestGiftCards: parsed.suggestGiftCards !== false,
    };
  } catch {
    return defaults();
  }
}

export function writeAiConfig(patch: Partial<AiConfig>): AiConfig {
  const next: AiConfig = {
    ...readAiConfig(),
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  if (!existsSync(STORE_DIR)) mkdirSync(STORE_DIR, { recursive: true });
  writeFileSync(STORE_PATH, JSON.stringify(next, null, 2));
  return next;
}

export function aiLiveAvailable(): boolean {
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}
