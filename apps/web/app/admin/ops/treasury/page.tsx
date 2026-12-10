"use client";

import { useEffect, useState } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { api, formatMinor } from "@/lib/api";
import { LoadingBlock, StatusMessage } from "@/components/ui";

type Wallet = {
  assetCode: string;
  network: string;
  hotMinor: string;
  coldMinor: string;
  targetHotMinor: string;
  liabilitiesMinor: string;
  hotVsTarget: string;
};

export default function AdminTreasuryPage() {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [por, setPor] = useState(0);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void api
      .opsTreasury()
      .then((r) => {
        setWallets(r.wallets);
        setPor(r.proofOfReservesPct);
        setNote(r.note);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminChrome
      title="Treasury wallets"
      subtitle="Hot wallets refill from cold storage when they fall below target."
      active="/admin/ops/treasury"
    >
      {loading ? <LoadingBlock label="Loading treasury…" /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      {!loading && !error ? (
        <>
          <div className="tablewrap">
            <table className="stack">
              <thead>
                <tr>
                  <th>Wallet</th>
                  <th>Network</th>
                  <th className="n">Hot</th>
                  <th className="n">Cold</th>
                  <th>Hot vs target</th>
                  <th className="n">User liabilities</th>
                </tr>
              </thead>
              <tbody>
                {wallets.map((w) => (
                  <tr key={w.assetCode}>
                    <td data-l="Wallet">
                      <b>{w.assetCode}</b>
                    </td>
                    <td data-l="Network">{w.network}</td>
                    <td className="n" data-l="Hot">
                      {formatMinor(w.hotMinor, w.assetCode)}
                    </td>
                    <td className="n" data-l="Cold">
                      {formatMinor(w.coldMinor, w.assetCode)}
                    </td>
                    <td data-l="Hot vs target">
                      <span
                        className="pill"
                        style={
                          w.hotVsTarget === "below"
                            ? { background: "var(--warn-soft)", color: "var(--warn)" }
                            : undefined
                        }
                      >
                        {w.hotVsTarget}
                      </span>
                      <div className="small muted">
                        target {formatMinor(w.targetHotMinor, w.assetCode)}
                      </div>
                    </td>
                    <td className="n" data-l="Liabilities">
                      {formatMinor(w.liabilitiesMinor, w.assetCode)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {wallets.length === 0 ? <p className="muted">No wallet balances yet.</p> : null}
          </div>

          <div className="grid3" style={{ marginTop: 16 }}>
            <div className="card">
              <h3>Proof of reserves</h3>
              <div className="kpi" style={{ marginTop: 8 }}>
                <span className="v up">{por.toFixed(1)}%</span>
                <span className="small muted">Assets ÷ liabilities (stub custody split)</span>
              </div>
            </div>
            <div className="card soft">
              <h3>Note</h3>
              <p className="muted small" style={{ marginTop: 8 }}>
                {note}
              </p>
            </div>
          </div>
        </>
      ) : null}
    </AdminChrome>
  );
}
