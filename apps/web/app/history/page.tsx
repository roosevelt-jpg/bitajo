"use client";

import { useEffect, useState } from "react";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";

export default function HistoryPage() {
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  useEffect(() => setCountry(loadCountry() ?? "NG"), []);

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise" style={{ paddingBottom: "3rem" }}>
        <h1>History</h1>
        <p className="muted">Immutable receipt IDs will appear here from ledger-backed movements.</p>
        <div
          className="panel"
          style={{
            marginTop: "1rem",
            minHeight: 180,
            display: "grid",
            placeItems: "center",
            color: "var(--text-muted)",
          }}
        >
          No activity yet
        </div>
      </section>
    </main>
  );
}
