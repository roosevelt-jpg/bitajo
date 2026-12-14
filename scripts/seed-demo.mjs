#!/usr/bin/env node
/**
 * Demo seed — creates NG + GH users via API (API must be running).
 * Password /auth/signup is fail-closed under Firebase Auth; this script
 * reports the API error instead of inventing users.
 * Usage: node scripts/seed-demo.mjs
 */
const API = process.env.NEXT_PUBLIC_API_URL ?? process.env.API_URL ?? "http://localhost:3001";

async function req(path, body) {
  const res = await fetch(`${API}/v1${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(`${path}: ${res.status} ${JSON.stringify(data)}`);
  return data;
}

function userIdFromToken(token) {
  const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  const payload = JSON.parse(Buffer.from(part, "base64").toString("utf8"));
  return payload.sub;
}

async function seedUser({ email, phone, countryCode }) {
  const fp = `seed-${countryCode}-${Date.now()}`;
  try {
    const auth = await req("/auth/signup", {
      email,
      phone,
      password: "BitajoDemo1!",
      countryCode,
      deviceFingerprint: fp,
      platform: "seed",
    });
    const userId = userIdFromToken(auth.accessToken);
    await req("/kyc/start", { userId, tierTarget: "L1" });
    const amount = countryCode === "NG" ? "5000000" : "50000";
    await req("/payments/simulate-fiat-deposit", {
      userId,
      amountMinor: amount,
      providerRef: `seed-${countryCode}-${Date.now()}`,
    });
    return { email, userId, countryCode };
  } catch (err) {
    return { email, countryCode, error: String(err.message ?? err) };
  }
}

const results = [];
results.push(
  await seedUser({
    email: `demo.ng.${Date.now()}@bitajo.local`,
    phone: `+234801${String(Date.now()).slice(-7)}`,
    countryCode: "NG",
  }),
);
results.push(
  await seedUser({
    email: `demo.gh.${Date.now()}@bitajo.local`,
    phone: `+23324${String(Date.now()).slice(-7)}`,
    countryCode: "GH",
  }),
);

console.log(JSON.stringify({ api: API, results }, null, 2));
