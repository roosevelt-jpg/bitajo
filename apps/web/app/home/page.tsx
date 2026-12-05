"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, loadUserId } from "@/lib/api";

type Balance = {
  assetCode: string;
  availableMinor: string;
  available: number;
  isHomeFiat: boolean;
};

export default function HomePage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [balances, setBalances] = useState<Balance[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const userId = loadUserId();
    if (!userId) {
      router.replace("/login");
      return;
    }
    try {
      const data = await api.getBalances(userId);
      setCountry((data.countryCode as "NG" | "GH") || loadCountry() || "NG");
      setBalances(data.balances);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load balances");
    }
  }, [router]);

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
    void refresh();
  }, [refresh]);

  const primary =
    balances.find((b) => b.isHomeFiat) ??
    balances[0] ?? {
      assetCode: country === "NG" ? "NGN" : "GHS",
      available: 0,
      availableMinor: "0",
      isHomeFiat: true,
    };

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise" style={{ padding: "1rem 0 3rem", display: "grid", gap: "1.5rem" }}>
        <div>
          <p className="muted" style={{ marginBottom: "0.35rem" }}>
            Available balance
          </p>
          <p
            className="balance-hero brand"
            style={{ fontSize: "clamp(2.4rem, 6vw, 3.6rem)", margin: 0 }}
          >
            {primary.available.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 8,
            })}{" "}
            <span style={{ fontSize: "0.45em" }}>{primary.assetCode}</span>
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

        {error ? <p style={{ color: "var(--danger)" }}>{error}</p> : null}

        <div style={{ display: "grid", gap: "0.75rem" }}>
          {balances.map((b) => (
            <div
              key={b.assetCode}
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "0.85rem 0",
                borderBottom: "1px solid var(--border)",
              }}
            >
              <div>
                <strong>{b.assetCode}</strong>
                {b.isHomeFiat ? (
                  <div className="muted" style={{ fontSize: "0.85rem" }}>
                    Home currency
                  </div>
                ) : null}
              </div>
              <strong>
                {b.available.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 8,
                })}
              </strong>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
