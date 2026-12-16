"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { giftCardArtForBrand, GIFT_CARD_ART } from "@/lib/gift-card-art";
import { StatusMessage, SuccessMark } from "@/components/ui";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { currencySymbol } from "@/lib/currency-display";

const BRANDS = Object.keys(GIFT_CARD_ART);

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
  const [country, setCountry] = useState<"NG" | "GH">("GH");
  const [brand, setBrand] = useState(BRANDS[0]!);
  const [faceUsd, setFaceUsd] = useState("50");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [buyMsg, setBuyMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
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
      const first = res.items[0];
      if (first) {
        setSelectedProductId(first.productId);
        const price = first.fixedDenominations[0] ?? first.minAmount ?? 25;
        setBuyUnitPrice(String(price));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Catalog failed");
    }
  }, []);

  useEffect(() => {
    setCountry(loadCountry() ?? "GH");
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

  const sellArt = giftCardArtForBrand(brand);

  return (
    <AppShell country={country} title="Gift cards">
      <div className="pagettl">
        <div>
          <h1>Gift cards</h1>
          <p>
            Sell Amazon, Apple, Google Play, Steam and more into {currencySymbol(settle)}. Buy a US card when that brand is in the catalog. The face value and the amount you receive are shown before you confirm.
          </p>
        </div>
      </div>

      <div className="panel2">
        <div className="card stackv">
          <h3>Sell a gift card</h3>
          <div
            className="gc gc-face"
            style={{
              background: `radial-gradient(120% 100% at 100% 0%, ${sellArt.accent}, transparent 55%), ${sellArt.accent}`,
              backgroundImage: `url(${sellArt.src}), radial-gradient(120% 100% at 100% 0%, ${sellArt.accent}, transparent 55%)`,
              backgroundSize: "cover, cover",
              backgroundPosition: "center",
            }}
            aria-hidden
          >
            <img src={sellArt.src} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", borderRadius: "inherit", opacity: 0.95 }} />
            <b style={{ position: "relative", zIndex: 1 }}>{sellArt.label}</b>
            <span className="small" style={{ position: "relative", zIndex: 1, opacity: 0.9 }}>
              Sell rate shown before you confirm · <CountryFlag currency={settle} /> {currencySymbol(settle)}
            </span>
            <span className="den">${faceUsd || "0"}</span>
          </div>
          <div className="grid2" style={{ gap: 10 }}>
            {BRANDS.map((b) => {
              const art = giftCardArtForBrand(b);
              const on = brand === b;
              return (
                <button
                  key={b}
                  type="button"
                  className="gc"
                  onClick={() => setBrand(b)}
                  style={{
                    background: `#0b0d17`,
                    outline: on ? `2px solid ${art.accent}` : undefined,
                    boxShadow: on ? `0 0 0 2px ${art.accent}` : undefined,
                    position: "relative",
                    overflow: "hidden",
                    minHeight: 110,
                  }}
                >
                  <img
                    src={art.src}
                    alt=""
                    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.92 }}
                  />
                  <b style={{ position: "relative", zIndex: 1 }}>{b}</b>
                  <span className="small" style={{ position: "relative", zIndex: 1, opacity: 0.95 }}>
                    Sell to {currencySymbol(settle)}
                  </span>
                  <span className="den" style={{ position: "relative", zIndex: 1 }}>$100</span>
                </button>
              );
            })}
          </div>
          <label className="f">
            Face value (USD)
            <input type="number" min={1} step={1} value={faceUsd} onChange={(e) => setFaceUsd(e.target.value)} />
          </label>
          <label className="f">
            Code / image ref
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Card code"
            />
          </label>
          <button type="button" className="btn btn-primary btn-block" disabled={busy} onClick={() => void sell()}>
            {busy ? "Submitting…" : "Sell gift card"}
          </button>
        </div>

        <div className="card soft stackv">
          <h3>Buy</h3>
          <p className="muted" style={{ margin: 0 }}>
            Choose a brand, then buy. If a brand is unavailable, try again later.
          </p>
          {selected ? (
            <div
              className="gc gc-face"
              style={{
                background: giftCardArtForBrand(selected.brand).accent,
                position: "relative",
                overflow: "hidden",
              }}
              aria-hidden
            >
              <img
                src={giftCardArtForBrand(selected.brand).src}
                alt=""
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
              />
              <b style={{ position: "relative", zIndex: 1 }}>{selected.brand}</b>
              <span className="den" style={{ position: "relative", zIndex: 1 }}>${buyUnitPrice}</span>
            </div>
          ) : null}
          <label className="f">
            Product
            <select
              value={selectedProductId}
              onChange={(e) => {
                const id = e.target.value;
                setSelectedProductId(id);
                const p = catalog.find((c) => c.productId === id);
                if (p) {
                  setBuyUnitPrice(String(p.fixedDenominations[0] ?? p.minAmount ?? 25));
                }
              }}
            >
              {catalog.length === 0 ? (
                <option value="">No products</option>
              ) : (
                catalog.map((p) => (
                  <option key={p.productId} value={p.productId}>
                    {p.brand} — {p.productName}
                    {p.discountPercentage != null ? ` (−${p.discountPercentage}%)` : ""}
                  </option>
                ))
              )}
            </select>
          </label>
          <label className="f">
            Unit price ({selected?.currencyCode ?? "USD"})
            <input
              type="number"
              min={1}
              step={0.01}
              value={buyUnitPrice}
              onChange={(e) => setBuyUnitPrice(e.target.value)}
            />
          </label>
          {selected?.fixedDenominations?.length ? (
            <p className="small muted">Fixed: {selected.fixedDenominations.join(", ")}</p>
          ) : null}
          <button
            type="button"
            className="btn btn-ghost btn-block"
            disabled={!selectedProductId}
            onClick={() => void buyFromCatalog()}
          >
            Buy gift card
          </button>
          {buyMsg ? <StatusMessage kind="info">{buyMsg}</StatusMessage> : null}
        </div>
      </div>

      {result ? <SuccessMark label={result} /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
    </AppShell>
  );
}
