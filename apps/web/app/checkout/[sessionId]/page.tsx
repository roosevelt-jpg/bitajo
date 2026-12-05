"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { LoadingBlock, PageHeader, StatusMessage, SuccessMark } from "@/components/ui";

export default function CheckoutPayPage() {
  const params = useParams<{ sessionId: string }>();
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [session, setSession] = useState<{
    id: string;
    status: string;
    amountMinor: string;
    assetCode: string;
    description: string | null;
    merchantUserId: string | null;
    expiresAt: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getCheckout(params.sessionId);
      setSession(data.session);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Session not found");
    } finally {
      setLoading(false);
    }
  }, [params.sessionId]);

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
    if (!loadUserId()) router.replace("/login");
    void load();
  }, [load, router]);

  async function pay() {
    const userId = loadUserId();
    if (!userId || !session) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api.payCheckout({ sessionId: session.id, payerUserId: userId });
      setSession({
        ...session,
        ...res.session,
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise stack">
        <PageHeader title="Pay" subtitle="Bitajo checkout widget" country={country} />
        {loading ? <LoadingBlock label="Loading checkout…" /> : null}
        {session && !loading ? (
          <div className="panel stack">
            <strong>{session.description ?? "Payment"}</strong>
            <p
              className="brand"
              style={{ fontSize: "2rem", margin: 0 }}
            >
              {formatMinor(session.amountMinor, session.assetCode)} {session.assetCode}
            </p>
            <p className="muted" style={{ margin: 0 }}>
              Status {session.status} · expires {new Date(session.expiresAt).toLocaleString()}
            </p>
            {session.status === "OPEN" ? (
              <button type="button" className="btn" disabled={busy} onClick={() => void pay()}>
                {busy ? "Paying…" : "Pay from wallet"}
              </button>
            ) : null}
          </div>
        ) : null}
        {done ? <SuccessMark label="Payment complete" /> : null}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </main>
  );
}
