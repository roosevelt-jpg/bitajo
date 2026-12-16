"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { ASSET_SCALE } from "@bitajo/shared";
import { LoadingBlock, StatusMessage, SuccessMark } from "@/components/ui";
import { CurrencyPairMark } from "@/components/ui/AssetMark";

type Offer = {
  id: string;
  sellAsset: string;
  sellAmountMinor: string;
  wantAsset: string;
  wantAmountMinor: string;
  feeBps: number;
  feeMinor: string;
  status: string;
  note: string | null;
  mine: boolean;
  role: "maker" | "taker" | null;
};

export default function P2pPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("GH");
  const [offers, setOffers] = useState<Offer[]>([]);
  const [mine, setMine] = useState<Offer[]>([]);
  const [feeBps, setFeeBps] = useState(50);
  const [sellAsset, setSellAsset] = useState("USDT");
  const [wantAsset, setWantAsset] = useState("GHS");
  const [sellAmount, setSellAmount] = useState("50");
  const [wantAmount, setWantAmount] = useState("750");
  const [note, setNote] = useState("");
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const userId = loadUserId();
    if (!userId) {
      router.replace("/login");
      return;
    }
    setLoading(true);
    try {
      const [open, own, balances] = await Promise.all([
        api.listP2pOffers(userId),
        api.listMyP2pOffers(userId),
        api.getBalances(userId),
      ]);
      setCountry((balances.countryCode as "NG" | "GH") || "GH");
      setWantAsset(balances.homeFiat || "GHS");
      setOffers(open.items);
      setFeeBps(open.feeBpsDefault);
      setMine(own.items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load P2P market");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    setCountry(loadCountry() ?? "GH");
    void refresh();
  }, [refresh]);

  function toMinor(asset: string, amount: string) {
    const scale = ASSET_SCALE[asset as keyof typeof ASSET_SCALE] ?? 2;
    return String(Math.round(Number(amount) * 10 ** scale));
  }

  async function createOffer(e: React.FormEvent) {
    e.preventDefault();
    const userId = loadUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      await api.createP2pOffer({
        userId,
        sellAsset,
        sellAmountMinor: toMinor(sellAsset, sellAmount),
        wantAsset,
        wantAmountMinor: toMinor(wantAsset, wantAmount),
        note: note || undefined,
        pin,
        idempotencyKey: `p2p-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      });
      setMessage("Offer posted — sell amount is locked in escrow");
      setPin("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create offer");
    } finally {
      setBusy(false);
    }
  }

  async function take(offerId: string) {
    const userId = loadUserId();
    if (!userId) return;
    if (pin.length !== 6) {
      setError("Enter your 6-digit PIN to take an offer");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.takeP2pOffer({
        userId,
        offerId,
        pin,
        idempotencyKey: `p2p-take-${offerId}-${Date.now()}`,
      });
      setMessage("Trade settled — escrow released");
      setPin("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Take failed");
    } finally {
      setBusy(false);
    }
  }

  async function cancel(offerId: string) {
    const userId = loadUserId();
    if (!userId) return;
    if (pin.length !== 6) {
      setError("Enter your 6-digit PIN to cancel");
      return;
    }
    setBusy(true);
    try {
      await api.cancelP2pOffer({ userId, offerId, pin });
      setMessage("Offer cancelled — escrow unlocked");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cancel failed");
    } finally {
      setBusy(false);
    }
  }

  const assets = ["GHS", "NGN", "USD", "USDT", "USDC", "BTC"];

  return (
    <AppShell country={country} title="P2P">
      <div className="pagettl">
        <div>
          <h1>P2P exchange</h1>
          <p>
            Trade directly with other Sawa members. Your sell amount locks in escrow until a buyer
            takes it — Sawa takes a {feeBps / 100}% escrow fee from the buyer.
          </p>
        </div>
      </div>

      <div className="card soft stackv" style={{ marginBottom: 12 }}>
        <strong>How escrow works</strong>
        <ul className="muted" style={{ margin: 0, paddingLeft: 18 }}>
          <li>Seller posts a rate and locks the asset they are selling</li>
          <li>Buyer pays the wanted amount + {feeBps / 100}% platform fee</li>
          <li>Sawa releases both sides atomically — no trust required between peers</li>
        </ul>
      </div>

      <label className="f" style={{ maxWidth: 280, marginBottom: 12 }}>
        Transaction PIN (for post / take / cancel)
        <input
          inputMode="numeric"
          maxLength={6}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
        />
      </label>

      <div className="panel2">
        <form className="card stackv" onSubmit={(e) => void createOffer(e)}>
          <h3>Post an offer</h3>
          <div className="grid2" style={{ gap: 12 }}>
            <label className="f">
              You sell
              <select value={sellAsset} onChange={(e) => setSellAsset(e.target.value)}>
                {assets.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
            <label className="f">
              Amount
              <input
                type="number"
                min={0}
                step="any"
                value={sellAmount}
                onChange={(e) => setSellAmount(e.target.value)}
                required
              />
            </label>
            <label className="f">
              You want
              <select value={wantAsset} onChange={(e) => setWantAsset(e.target.value)}>
                {assets.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
            <label className="f">
              Amount
              <input
                type="number"
                min={0}
                step="any"
                value={wantAmount}
                onChange={(e) => setWantAmount(e.target.value)}
                required
              />
            </label>
          </div>
          <label className="f">
            Note <span className="hint">(optional)</span>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Fast settle" />
          </label>
          <p className="small muted" style={{ margin: 0 }}>
            Buyer pays {wantAmount} {wantAsset} + ~{((Number(wantAmount) * feeBps) / 10000).toFixed(4)}{" "}
            {wantAsset} fee
          </p>
          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={busy || pin.length !== 6 || sellAsset === wantAsset}
          >
            Lock &amp; post offer
          </button>
        </form>

        <div className="stackv">
          <h3 style={{ margin: 0 }}>Open market</h3>
          {loading ? <LoadingBlock label="Loading offers…" /> : null}
          {!loading && offers.length === 0 ? (
            <p className="muted">No open offers yet — be the first.</p>
          ) : null}
          {offers.map((o) => (
            <div key={o.id} className="card stackv">
              <div className="row between">
                <CurrencyPairMark from={o.sellAsset} to={o.wantAsset} />
                <span className="pill">{o.mine ? "Yours" : o.status}</span>
              </div>
              <p style={{ margin: 0 }}>
                Sell <strong>{formatMinor(o.sellAmountMinor, o.sellAsset)} {o.sellAsset}</strong> for{" "}
                <strong>{formatMinor(o.wantAmountMinor, o.wantAsset)} {o.wantAsset}</strong>
              </p>
              <p className="small muted" style={{ margin: 0 }}>
                Escrow fee {o.feeBps / 100}% · {formatMinor(o.feeMinor, o.wantAsset)} {o.wantAsset}
                {o.note ? ` · ${o.note}` : ""}
              </p>
              {o.mine ? (
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={() => void cancel(o.id)}
                >
                  Cancel &amp; unlock
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy}
                  onClick={() => void take(o.id)}
                >
                  Take offer
                </button>
              )}
            </div>
          ))}

          {mine.some((o) => o.status !== "OPEN") ? (
            <>
              <h3 style={{ margin: "8px 0 0" }}>Your recent trades</h3>
              {mine
                .filter((o) => o.status !== "OPEN")
                .slice(0, 8)
                .map((o) => (
                  <div key={o.id} className="card soft row between">
                    <span>
                      {o.sellAsset}→{o.wantAsset} · {o.status}
                      {o.role ? ` · ${o.role}` : ""}
                    </span>
                    <span className="pill">{o.status}</span>
                  </div>
                ))}
            </>
          ) : null}
        </div>
      </div>

      {message ? <SuccessMark label={message} /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
    </AppShell>
  );
}
