#!/usr/bin/env node
/**
 * Bitajo API smoke — health, corridors default-off, ops flags.
 * Usage: node scripts/smoke-api.mjs
 */
const API = process.env.NEXT_PUBLIC_API_URL ?? process.env.API_URL ?? "http://localhost:3001";

async function get(path) {
  const res = await fetch(`${API}/v1${path}`);
  const data = await res.json();
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  return data;
}

const health = await get("/health");
const corridors = await get("/corridors");
const metrics = await get("/health/metrics");

const expansionOff = (corridors.expansion ?? []).every((c) => c.enabled === false);
const liveOn = (corridors.live ?? []).every((c) => c.enabled === true);

if (health.service !== "bitajo-api") throw new Error("unexpected health service");
if (!expansionOff) throw new Error("expansion corridors should be disabled by default");
if (!liveOn) throw new Error("NG/GH should be live");

console.log(
  JSON.stringify(
    {
      ok: true,
      health: health.status,
      live: corridors.live?.map((c) => c.countryCode),
      expansionOff,
      metricKeys: Object.keys(metrics.counters ?? {}).length,
    },
    null,
    2,
  ),
);
