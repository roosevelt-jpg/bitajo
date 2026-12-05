"use client";

import { useEffect, useState } from "react";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";

export default function DepositPage() {
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  useEffect(() => setCountry(loadCountry() ?? "NG"), []);
  const fiat = country === "NG" ? "NGN" : "GHS";

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise" style={{ maxWidth: 560, display: "grid", gap: "1rem", paddingBottom: "3rem" }}>
        <h1 style={{ marginBottom: 0 }}>Deposit</h1>
        <p className="muted">Fund your Bitajo {fiat} wallet or receive crypto via omnibus custodian.</p>

        <div className="panel" style={{ display: "grid", gap: "0.65rem" }}>
          <strong>{fiat} virtual account</strong>
          <p className="muted" style={{ margin: 0 }}>
            Shell — API issues a partner VA (`POST /v1/wallets/:userId/virtual-account`).
          </p>
          <code style={{ color: "var(--sand)" }}>•••• •••• ••••</code>
        </div>

        <div className="panel" style={{ display: "grid", gap: "0.65rem" }}>
          <strong>Crypto address</strong>
          <p className="muted" style={{ margin: 0 }}>
            BTC / USDT / USDC deposit addresses from the custodian mock.
          </p>
          <button className="btn btn-ghost" type="button">
            Generate address
          </button>
        </div>
      </section>
    </main>
  );
}
