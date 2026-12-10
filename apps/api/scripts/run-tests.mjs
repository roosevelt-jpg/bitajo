import { readdirSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL("..", import.meta.url)));
const testDir = join(root, "test");
const files = readdirSync(testDir)
  .filter((name) => name.endsWith(".spec.ts"))
  .map((name) => join(testDir, name))
  .sort();

if (files.length === 0) {
  console.error("No test/*.spec.ts files found");
  process.exit(1);
}

const result = spawnSync("pnpm", ["exec", "tsx", "--test", ...files], {
  cwd: root,
  stdio: "inherit",
  shell: process.platform === "win32",
});

process.exit(result.status ?? 1);
