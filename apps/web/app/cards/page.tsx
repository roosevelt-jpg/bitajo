"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { networkFromBinHint } from "@/components/ui/CardNetworkLogo";
import { BjCard } from "@/components/ui/BjCard";
import { Icon } from "@/components/ui/Icon";
import { LoadingBlock, StatusMessage, SuccessMark } from "@/components/ui";
import { isAppScreenPreview, markAppScreenEmbed } from "@/lib/app-screen-preview";

type Card = {
  id: string;
  last4: string;
  status: string;
  expMonth: number;
  expYear: number;
  dailyLimitMinor: string;
  monthlyLimitMinor: string;
  pinSet: boolean;
  onlineEnabled: boolean;
  atmEnabled: boolean;
  mccBlocks?: string[];
  product?: string;
  form?: string;
  color?: string;
};

export default function CardsPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("GH");
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pin, setPin] = useState("");
  const [txnPin, setTxnPin] = useState("");
  const [topUpUsd, setTopUpUsd] = useState("25");
  const [dailyLimit, setDailyLimit] = useState("500");
  const [onlineEnabled, setOnlineEnabled] = useState(true);
  const [atmEnabled, setAtmEnabled] = useState(false);
  const [mccBlocks, setMccBlocks] = useState<string[]>(["7995"]);
  const [message, setMessage] = useState<string | null>(null);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [wallets, setWallets] = useState<Array<{ assetCode: string; available: number }>>([]);
  const [products, setProducts] = useState<
    Array<{
      product: string;
      label: string;
      eligible: boolean;
      minTier: string;
      feeMinor: string;
      form: string;
      color: string;
    }>
  >([]);
  const [product, setProduct] = useState("cobalt");
  const [shipName, setShipName] = useState("");
  const [shipLine, setShipLine] = useState("");
  const [shipCity, setShipCity] = useState("");

  const MCC_OPTIONS = [
    { code: "7995", label: "Gambling" },
    { code: "5813", label: "Bars & nightlife" },
    { code: "7994", label: "Video games / arcades" },
    { code: "6051", label: "Crypto / quasi-cash" },
    { code: "7273", label: "Dating" },
  ] as const;

  const card = cards.find((c) => c.id === selectedId) ?? cards[0] ?? null;

  useEffect(() => {
    if (!card) return;
    setOnlineEnabled(card.onlineEnabled);
    setAtmEnabled(card.atmEnabled);
    setMccBlocks(card.mccBlocks?.length ? card.mccBlocks : ["7995"]);
    setDailyLimit(String(Number(card.dailyLimitMinor) / 100));
  }, [card?.id]);

  const refresh = useCallback(async () => {
    if (isAppScreenPreview()) {
      markAppScreenEmbed();
      setCountry("GH");
      setProducts([
        { product: "cobalt", label: "Cobalt virtual", eligible: true, minTier: "L1", feeMinor: "0", form: "VIRTUAL", color: "cobalt" },
        { product: "metal", label: "Metal virtual", eligible: true, minTier: "L2", feeMinor: "0", form: "VIRTUAL", color: "metal" },
        { product: "physical", label: "Physical multi-currency", eligible: true, minTier: "L2", feeMinor: "1500", form: "PHYSICAL", color: "ink" },
      ]);
      setCards([
        {
          id: "preview-card",
          last4: "2041",
          status: "ACTIVE",
          expMonth: 8,
          expYear: 2028,
          dailyLimitMinor: "50000",
          monthlyLimitMinor: "200000",
          pinSet: true,
          onlineEnabled: true,
          atmEnabled: false,
          product: "cobalt",
          form: "VIRTUAL",
          color: "cobalt",
        },
      ]);
      setWallets([
        { assetCode: "USD", available: 842.5 },
        { assetCode: "GHS", available: 3210 },
      ]);
      setSelectedId("preview-card");
      setLoading(false);
      setError(null);
      return;
    }
    const userId = loadUserId();
    if (!userId) {
      router.replace("/login");
      return;
    }
    setLoading(true);
    try {
      const [data, balances, catalog] = await Promise.all([
        api.listCards(userId),
        api.getBalances(userId).catch(() => null),
        api.cardProducts(userId).catch(() => null),
      ]);
      if (catalog?.items) setProducts(catalog.items);
      setCards(data.items);
      if (balances?.balances) {
        const ordered = [...balances.balances].sort((a, b) => {
          if (a.isHomeFiat) return -1;
          if (b.isHomeFiat) return 1;
          return b.available - a.available;
        });
        setWallets(
          ordered.map((b) => ({
            assetCode: b.assetCode,
            available: b.available,
          })),
        );
      }
      const first = data.items[0];
      if (first) {
        setOnlineEnabled(first.onlineEnabled);
        setAtmEnabled(first.atmEnabled);
        setMccBlocks(first.mccBlocks?.length ? first.mccBlocks : ["7995"]);
        setDailyLimit(String(Number(first.dailyLimitMinor) / 100));
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load cards");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    setCountry(loadCountry() ?? "GH");
    void refresh();
  }, [refresh]);

  async function issue() {
    const userId = loadUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api.issueCard(
        userId,
        undefined,
        product,
        product === "physical"
          ? {
              name: shipName,
              line1: shipLine,
              city: shipCity,
              country,
            }
          : undefined,
      );
      setMessage(`Card ****${res.card.last4} · ${res.card.status}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Issue failed");
    } finally {
      setBusy(false);
    }
  }

  async function toggleFreeze() {
    const userId = loadUserId();
    if (!userId || !card) return;
    setBusy(true);
    try {
      const res = await api.freezeCard({
        userId,
        cardId: card.id,
        freeze: card.status === "ACTIVE",
      });
      setMessage(`Card ****${res.card.last4} · ${res.card.status}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Freeze failed");
    } finally {
      setBusy(false);
    }
  }

  async function topUp() {
    const userId = loadUserId();
    if (!userId || !card) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api.topUpCard({
        userId,
        cardId: card.id,
        amountMinor: String(Math.round(Number(topUpUsd) * 100)),
        pin: txnPin,
        idempotencyKey: `ctu-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      });
      setMessage(
        `Top-up ${formatMinor(res.topUp.amountMinor, "USD")} USD` +
          (res.topUp.cardBalanceMinor
            ? ` · card bal ${formatMinor(res.topUp.cardBalanceMinor, "USD")}`
            : ""),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Top-up failed");
    } finally {
      setBusy(false);
    }
  }

  async function savePin() {
    const userId = loadUserId();
    if (!userId || !card) return;
    setBusy(true);
    try {
      const res = await api.setCardPin({ userId, cardId: card.id, pinBlock: pin });
      setMessage(res.card.pinSet ? "PIN set" : "PIN not set");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "PIN failed");
    } finally {
      setBusy(false);
    }
  }

  async function saveControls() {
    const userId = loadUserId();
    if (!userId || !card) return;
    setBusy(true);
    try {
      await api.setCardControls({
        userId,
        cardId: card.id,
        dailyLimitMinor: String(Math.round(Number(dailyLimit) * 100)),
        onlineEnabled,
        atmEnabled,
        mccBlocks,
      });
      setMessage(`Controls saved · $${dailyLimit}/day`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Controls failed");
    } finally {
      setBusy(false);
    }
  }

  function toggleMcc(code: string) {
    setMccBlocks((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  }

  async function start3ds() {
    const userId = loadUserId();
    if (!userId || !card) return;
    setBusy(true);
    try {
      const res = await api.create3ds({
        userId,
        cardId: card.id,
        amountMinor: "1299",
        merchantName: "Mock Merchant",
      });
      setChallengeId(res.challengeId);
      setMessage(`3DS pending · ${res.challengeId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "3DS failed");
    } finally {
      setBusy(false);
    }
  }

  async function resolve3ds(approve: boolean) {
    const userId = loadUserId();
    if (!userId || !challengeId) return;
    setBusy(true);
    try {
      const res = await api.resolve3ds({ userId, challengeId, approve });
      setMessage(`3DS ${res.status}`);
      setChallengeId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "3DS resolve failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell country={country} title="Cards">
      <div className="pagettl">
        <div>
          <h1>Cards</h1>
          <p>Spend anywhere online. Freeze, set limits, and block merchant categories.</p>
        </div>
        {cards.length > 0 ? (
          <button className="btn btn-primary" type="button" disabled={busy} onClick={() => void issue()}>
            New card
          </button>
        ) : null}
      </div>

      {loading ? <LoadingBlock label="Loading cards…" /> : null}

      {!loading ? (
        <div className="card stackv">
          <h3>Choose a card</h3>
          <p className="muted" style={{ margin: 0 }}>
            KYC level sets the colour and limits. Physical multi-currency cards ship for $15.
          </p>
          <div className="grid3">
            {products.map((p) => (
              <button
                key={p.product}
                type="button"
                className={`card ${product === p.product ? "brand" : "soft"}`}
                disabled={!p.eligible}
                onClick={() => setProduct(p.product)}
                style={{ textAlign: "left" }}
              >
                <b>{p.label}</b>
                <div className="small">{p.eligible ? p.form : `Needs ${p.minTier}`}</div>
              </button>
            ))}
          </div>
          {product === "physical" ? (
            <div className="grid2">
              <label className="f">
                Recipient
                <input value={shipName} onChange={(e) => setShipName(e.target.value)} />
              </label>
              <label className="f">
                Address
                <input value={shipLine} onChange={(e) => setShipLine(e.target.value)} />
              </label>
              <label className="f">
                City
                <input value={shipCity} onChange={(e) => setShipCity(e.target.value)} />
              </label>
            </div>
          ) : null}
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void issue()}>
            Issue selected card
          </button>
        </div>
      ) : null}

      {card ? (
        <div className="panel2">
          <div className="stackv">
            <div className="cardrail">
              {cards.map((c, i) => {
                const fromBin = networkFromBinHint(c.last4);
                const theme =
                  c.color === "metal" || c.product === "metal"
                    ? "metal"
                    : c.color === "ink" || c.form === "PHYSICAL" || c.product === "physical"
                      ? "ink"
                      : "cobalt";
                return (
                  <button
                    key={c.id}
                    type="button"
                    className="bjcard-pick"
                    style={{ border: 0, background: "none", padding: 0, cursor: "pointer" }}
                    onClick={() => {
                      setSelectedId(c.id);
                      setFlipped(false);
                    }}
                  >
                    <BjCard
                      theme={theme}
                      label={c.form === "PHYSICAL" ? "Physical" : c.product ?? "Virtual"}
                      last4={c.last4}
                      wallets={wallets}
                      frozen={c.status !== "ACTIVE"}
                      flipped={c.id === card.id ? flipped : false}
                      exp={`${String(c.expMonth).padStart(2, "0")}/${String(c.expYear).slice(-2)}`}
                      net={fromBin === "mastercard" ? "mc" : "visa"}
                      style={{ maxWidth: "none", outline: c.id === card.id ? "2px solid var(--brand)" : undefined, borderRadius: 18 }}
                    />
                  </button>
                );
              })}
              <button type="button" className="addcard" disabled={busy} onClick={() => void issue()}>
                <Icon name="plus" />
                New card
              </button>
            </div>
            <div className="ractions">
              <button type="button" className={flipped ? "on" : undefined} onClick={() => setFlipped((v) => !v)}>
                <span className="rb"><Icon name="eye" /></span>
                Details
              </button>
              <button type="button" className={card.status !== "ACTIVE" ? "on" : undefined} disabled={busy} onClick={() => void toggleFreeze()}>
                <span className="rb"><Icon name="lock" /></span>
                <span className="lab">{card.status === "ACTIVE" ? "Freeze" : "Unfreeze"}</span>
              </button>
              <button type="button" disabled={busy} onClick={() => void topUp()}>
                <span className="rb"><Icon name="plus" /></span>
                Top up
              </button>
            </div>
            <div className="row">
              <button className="btn btn-ghost" type="button" disabled={busy} onClick={() => void start3ds()}>
                Mock 3DS
              </button>
            </div>
            {challengeId ? (
              <div className="row">
                <button className="btn btn-primary" type="button" disabled={busy} onClick={() => void resolve3ds(true)}>
                  Approve 3DS
                </button>
                <button className="btn btn-ghost" type="button" disabled={busy} onClick={() => void resolve3ds(false)}>
                  Deny
                </button>
              </div>
            ) : null}
          </div>

          <div className="stackv">
            <div className="card soft stackv">
              <h3>Top up from USD wallet</h3>
              <label className="f">
                Amount (USD)
                <input type="number" min={1} value={topUpUsd} onChange={(e) => setTopUpUsd(e.target.value)} />
              </label>
              <label className="f">
                Transaction PIN
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={txnPin}
                  onChange={(e) => setTxnPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                />
              </label>
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy || txnPin.length !== 6}
                onClick={() => void topUp()}
              >
                Top up
              </button>
            </div>
            <div className="card stackv">
              <h3>PIN + spend controls</h3>
              <label className="f">
                Card PIN
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="4–6 digit PIN"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                />
              </label>
              <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => void savePin()}>
                Set PIN {card.pinSet ? "(set)" : ""}
              </button>
              <label className="f">
                Daily limit (USD)
                <input type="number" value={dailyLimit} onChange={(e) => setDailyLimit(e.target.value)} />
              </label>
              <label className="row" style={{ gap: 8, alignItems: "center" }}>
                <input
                  type="checkbox"
                  checked={onlineEnabled}
                  onChange={(e) => setOnlineEnabled(e.target.checked)}
                />
                Online payments
              </label>
              <label className="row" style={{ gap: 8, alignItems: "center" }}>
                <input
                  type="checkbox"
                  checked={atmEnabled}
                  onChange={(e) => setAtmEnabled(e.target.checked)}
                />
                ATM withdrawals
              </label>
              <div className="stackv" style={{ gap: 6 }}>
                <span className="small muted">Block merchant categories</span>
                {MCC_OPTIONS.map((opt) => (
                  <label key={opt.code} className="row" style={{ gap: 8, alignItems: "center" }}>
                    <input
                      type="checkbox"
                      checked={mccBlocks.includes(opt.code)}
                      onChange={() => toggleMcc(opt.code)}
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
              <p className="small muted">
                Current daily {formatMinor(card.dailyLimitMinor, "USD")} USD · monthly{" "}
                {formatMinor(card.monthlyLimitMinor, "USD")} USD
              </p>
              <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => void saveControls()}>
                Save controls
              </button>
            </div>
            <div className="card soft stackv">
              <h3>Physical + wallet pay</h3>
              <p className="muted" style={{ margin: 0 }}>
                Metal physical cards and Apple Pay / Google Pay provisioning are on the roadmap.
                Your virtual card works for online checkout today — freeze it anytime from this screen.
              </p>
              <button type="button" className="btn btn-ghost" disabled>
                Join physical card waitlist
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {message ? <SuccessMark label={message} /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
    </AppShell>
  );
}
