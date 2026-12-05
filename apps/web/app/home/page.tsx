"use client";

import { useEffect, useState } from "react";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";

const demoBalances = {
  NG: [
    { asset: "NGN", label: "Naira", amount: "0.00" },
    { asset: "USDT", label: "Tether", amount: "0.00" },
    { asset: "BTC", label: "Bitcoin", amount: "0.00000000" },
  ],
  GH: [
    { asset: "GHS", label: "Cedi", amount: "0.00" },
    { asset: "USDT", label: "Tether", amount: "0.00" },
    { asset: "BTC", label: "Bitcoin", amount: "0.00000000" },
  ],
};

export default function HomePage() {
  const [country, setCountry] = useState<"NG" | "GH">("NG");

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
  }, []);

  const balances = demoBalances[country];
  const primary = balances[0]!;

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise" style={{ padding: "1rem 0 3rem", display: "grid", gap: "1.5rem" }}>
        <div>
          <p className="muted" style={{ marginBottom: "0.35rem" }}>
            Available balance
          </p>
          <p className="balance-hero brand" style={{ fontSize: "clamp(2.4rem, 6vw, 3.6rem)", margin: 0 }}>
            {primary.amount} <span style={{ fontSize: "0.45em" }}>{primary.asset}</span>
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
          <a className="btn" href="/deposit">
            Add money
          </a>
          <a className="btn btn-ghost" href="/convert">
            Convert
          </a>
          <a className="btn btn-ghost" href="/withdraw">
            Withdraw
          </a>
        </div>

        <div style={{ display: "grid", gap: "0.75rem" }}>
          {balances.map((b) => (
            <div
              key={b.asset}
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "0.85rem 0",
                borderBottom: "1px solid var(--border)",
              }}
            >
              <div>
                <strong>{b.label}</strong>
                <div className="muted" style={{ fontSize: "0.85rem" }}>
                  {b.asset}
                </div>
              </div>
              <strong>{b.amount}</strong>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
