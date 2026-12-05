"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { PageHeader, StatusMessage, SuccessMark } from "@/components/ui";

const BRANDS = ["Amazon", "Apple", "Google Play", "Steam", "Xbox", "Nike"];

type CatalogItem = {
  productId: string;
  brand: string;
  productName: string;
  countryCode: string;
  currencyCode: string;
  denominationType: string;
  minAmount: number | null;
  maxAmount: number | null;
  fixedDenominations: number[];
  discountPercentage: number | null;
};

export default function GiftCardsPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [brand, setBrand] = useState(BRANDS[0]!);
  const [faceUsd, setFaceUsd] = useState("50");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [buyMsg, setBuyMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [catalogProvider, setCatalogProvider] = useState<string>("");
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [buyUnitPrice, setBuyUnitPrice] = useState("25");
  const settle = country === "NG" ? "NGN" : "GHS";

  const selected = catalog.find((p) => p.productId === selectedProductId) ?? null;

  const loadCatalog = useCallback(async () => {
    const userId = loadUserId();
    if (!userId) return;
    try {
      const res = await api.giftCardCatalog(userId, { countryCode: "US" });
      setCatalog(res.items);
      setCatalogProvider(res.provider);
      const first = res.items[0];
      if (first) {
        setSelectedProductId(first.productId);
        const price =
          first.fixedDenominations[0] ?? first.minAmount ?? 25;
        setBuyUnitPrice(String(price));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Catalog failed");
    }
  }, []);

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
    if (!loadUserId()) router.replace("/login");
    else void loadCatalog();
  }, [router, loadCatalog]);

  async function sell() {
    const userId = loadUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const faceValueMinor = String(Math.round(Number(faceUsd) * 100));
      const res = await api.giftCardSell({
        userId,
        brand,
        faceValueMinor,
        codeOrImageRef: code || `CODE-${Date.now()}`,
        idempotencyKey: `gc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      });
      const o = res.order;
      setResult(
        `${o.brand} · ${o.status}` +
          (o.settlementMinor !== "0"
            ? ` · ${formatMinor(o.settlementMinor, o.settlementAsset)} ${o.settlementAsset}`
            : "") +
          (o.fraudDecision ? ` · fraud: ${o.fraudDecision}` : ""),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sell failed");
    } finally {
      setBusy(false);
    }
  }

  async function buyFromCatalog() {
    const userId = loadUserId();
    if (!userId || !selectedProductId) return;
    setBuyMsg(null);
    setError(null);
    try {
      const res = await api.giftCardBuy({
        userId,
        productId: selectedProductId,
        unitPrice: buyUnitPrice,
        quantity: 1,
        idempotencyKey: `gcbuy-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      });
      if (res.supported === false) {
        setBuyMsg(res.message ?? "Buy not supported");
        return;
      }
      setBuyMsg(
        `${res.status ?? "ok"} · ${res.provider ?? ""} · ${res.totalAmount ?? ""} ${res.currencyCode ?? ""}` +
          (res.message ? ` · ${res.message}` : ""),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Buy failed");
    }
  }

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise stack">
        <PageHeader
          title="Gift cards"
          subtitle={`Sell-first settle to ${settle}. Buy catalog via ${catalogProvider || "mock"} (Reloadly when live).`}
          country={country}
        />

        <div className="panel stack">
          <label className="stack" style={{ gap: "0.35rem" }}>
            <span className="muted">Brand</span>
            <select value={brand} onChange={(e) => setBrand(e.target.value)}>
              {BRANDS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </label>
          <label className="stack" style={{ gap: "0.35rem" }}>
            <span className="muted">Face value (USD)</span>
            <input
              type="number"
              min={1}
              step={1}
              value={faceUsd}
              onChange={(e) => setFaceUsd(e.target.value)}
            />
          </label>
          <label className="stack" style={{ gap: "0.35rem" }}>
            <span className="muted">Code / image ref</span>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="AMZN-XXXX or review-me"
            />
          </label>
          <button type="button" className="btn" disabled={busy} onClick={() => void sell()}>
            {busy ? "Submitting…" : "Sell gift card"}
          </button>
        </div>

        <div className="panel stack">
          <strong>Buy</strong>
          <p className="muted" style={{ margin: 0 }}>
            Catalog + purchase behind PARTNERS_MODE (mock default; Reloadly when live).
          </p>
          <label className="stack" style={{ gap: "0.35rem" }}>
            <span className="muted">Product</span>
            <select
              value={selectedProductId}
              onChange={(e) => {
                const id = e.target.value;
                setSelectedProductId(id);
                const p = catalog.find((c) => c.productId === id);
                if (p) {
                  setBuyUnitPrice(
                    String(p.fixedDenominations[0] ?? p.minAmount ?? 25),
                  );
                }
              }}
            >
              {catalog.length === 0 ? (
                <option value="">No products</option>
              ) : (
                catalog.map((p) => (
                  <option key={p.productId} value={p.productId}>
                    {p.brand} — {p.productName}
                    {p.discountPercentage != null
                      ? ` (−${p.discountPercentage}%)`
                      : ""}
                  </option>
                ))
              )}
            </select>
          </label>
          <label className="stack" style={{ gap: "0.35rem" }}>
            <span className="muted">
              Unit price ({selected?.currencyCode ?? "USD"})
            </span>
            <input
              type="number"
              min={1}
              step={0.01}
              value={buyUnitPrice}
              onChange={(e) => setBuyUnitPrice(e.target.value)}
            />
          </label>
          {selected?.fixedDenominations?.length ? (
            <p className="muted" style={{ margin: 0 }}>
              Fixed: {selected.fixedDenominations.join(", ")}
            </p>
          ) : null}
          <button
            type="button"
            className="btn btn-ghost"
            disabled={!selectedProductId}
            onClick={() => void buyFromCatalog()}
          >
            Buy gift card
          </button>
          {buyMsg ? <StatusMessage kind="info">{buyMsg}</StatusMessage> : null}
        </div>

        {result ? <SuccessMark label={result} /> : null}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </main>
  );
}
