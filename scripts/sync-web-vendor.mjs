#!/usr/bin/env node
/**
 * Sync apps/web/vendor/{shared,db} from packages/* so Grok Build / npm
 * can install apps/web without pnpm workspace:* protocol.
 *
 * Run after changing packages/shared or packages/db:
 *   node scripts/sync-web-vendor.mjs
 */
import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const vendorRoot = path.join(root, "apps/web/vendor");

function reset(dir) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
}

reset(path.join(vendorRoot, "shared"));
mkdirSync(path.join(vendorRoot, "shared/src"), { recursive: true });
cpSync(path.join(root, "packages/shared/src"), path.join(vendorRoot, "shared/src"), {
  recursive: true,
});
writeFileSync(
  path.join(vendorRoot, "shared/package.json"),
  `${JSON.stringify(
    {
      name: "@bitajo/shared",
      version: "0.1.0",
      private: true,
      main: "./src/index.ts",
      types: "./src/index.ts",
      exports: {
        ".": {
          types: "./src/index.ts",
          default: "./src/index.ts",
        },
      },
    },
    null,
    2,
  )}\n`,
);

reset(path.join(vendorRoot, "db"));
mkdirSync(path.join(vendorRoot, "db/src"), { recursive: true });
mkdirSync(path.join(vendorRoot, "db/prisma"), { recursive: true });
for (const file of ["index.ts", "cms-seed-note.ts"]) {
  cpSync(path.join(root, "packages/db/src", file), path.join(vendorRoot, "db/src", file));
}
cpSync(
  path.join(root, "packages/db/prisma/schema.prisma"),
  path.join(vendorRoot, "db/prisma/schema.prisma"),
);
cpSync(
  path.join(root, "packages/db/prisma/migrations"),
  path.join(vendorRoot, "db/prisma/migrations"),
  { recursive: true },
);
const dbPkg = JSON.parse(readFileSync(path.join(root, "packages/db/package.json"), "utf8"));
writeFileSync(
  path.join(vendorRoot, "db/package.json"),
  `${JSON.stringify(
    {
      name: "@bitajo/db",
      version: dbPkg.version ?? "0.1.0",
      private: true,
      main: "./src/index.ts",
      types: "./src/index.ts",
      exports: {
        ".": {
          types: "./src/index.ts",
          default: "./src/index.ts",
        },
      },
      scripts: {
        postinstall:
          "DATABASE_URL=${DATABASE_URL:-postgresql://127.0.0.1:5432/bitajo} prisma generate",
      },
      // prisma CLI stays in dependencies so postinstall generate works under npm ci --omit=dev.
      dependencies: {
        "@prisma/client": dbPkg.dependencies?.["@prisma/client"] ?? "^6.3.1",
        prisma: dbPkg.devDependencies?.prisma ?? "^6.3.1",
      },
    },
    null,
    2,
  )}\n`,
);

console.log("Synced apps/web/vendor/{shared,db} from packages/*");
