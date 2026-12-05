"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { LoadingBlock, PageHeader, StatusMessage, SuccessMark } from "@/components/ui";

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
};

export default function CardsPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pin, setPin] = useState("");
  const [txnPin, setTxnPin] = useState("");
  const [topUpUsd, setTopUpUsd] = useState("25");
  const [dailyLimit, setDailyLimit] = useState("500");
  const [message, setMessage] = useState<string | null>(null);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const card = cards[0] ?? null;

  const refresh = useCallback(async () => {
    const userId = loadUserId();
    if (!userId) {
      router.replace("/login");
      return;
    }
    setLoading(true);
    try {
      const data = await api.listCards(userId);
      setCards(data.items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load cards");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
    void refresh();
  }, [refresh]);

  async function issue() {
    const userId = loadUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api.issueCard(userId);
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
        onlineEnabled: true,
        atmEnabled: false,
      });
      setMessage(`Daily limit $${dailyLimit}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Controls failed");
    } finally {
      setBusy(false);
    }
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
    <main className="shell">
      <AppNav country={country} />
      <section className="rise stack">
        <PageHeader
          title="Virtual card"
          subtitle="USD card — issue, freeze, top-up, PIN, 3DS, spend limits."
          country={country}
        />

        {loading ? <LoadingBlock label="Loading cards…" /> : null}

        {!loading && !card ? (
          <div className="panel stack">
            <p className="muted" style={{ margin: 0 }}>
              Requires KYC L1+. PAN is tokenized — never stored in full.
            </p>
            <button type="button" className="btn" disabled={busy} onClick={() => void issue()}>
              Issue USD card
            </button>
          </div>
        ) : null}

        {card ? (
          <>
            <div
              className="panel stack"
              style={{
                background:
                  "linear-gradient(135deg, rgba(61,220,151,0.12), rgba(210,180,140,0.08))",
                borderColor: "var(--border)",
              }}
            >
              <div className="muted">Bitajo USD · {card.status}</div>
              <div
                style={{
                  fontFamily: "ui-monospace, monospace",
                  fontSize: "1.45rem",
                  letterSpacing: "0.12em",
                  color: "var(--sand)",
                }}
              >
                •••• •••• •••• {card.last4}
              </div>
              <div className="row">
                <span className="muted">
                  Exp {String(card.expMonth).padStart(2, "0")}/{card.expYear}
                </span>
                <span className="muted">
                  Daily {formatMinor(card.dailyLimitMinor, "USD")} USD
                </span>
              </div>
            </div>

            <div className="panel stack">
              <div className="row" style={{ gap: "0.5rem", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={() => void toggleFreeze()}
                >
                  {card.status === "ACTIVE" ? "Freeze" : "Unfreeze"}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={() => void start3ds()}
                >
                  Mock 3DS
                </button>
              </div>
              {challengeId ? (
                <div className="row" style={{ gap: "0.5rem" }}>
                  <button
                    type="button"
                    className="btn"
                    disabled={busy}
                    onClick={() => void resolve3ds(true)}
                  >
                    Approve 3DS
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    disabled={busy}
                    onClick={() => void resolve3ds(false)}
                  >
                    Deny
                  </button>
                </div>
              ) : null}
            </div>

            <div className="panel stack">
              <strong>Top up from USD wallet</strong>
              <input
                type="number"
                min={1}
                value={topUpUsd}
                onChange={(e) => setTopUpUsd(e.target.value)}
              />
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder="Transaction PIN"
                value={txnPin}
                onChange={(e) => setTxnPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
              />
              <button
                type="button"
                className="btn"
                disabled={busy || txnPin.length !== 6}
                onClick={() => void topUp()}
              >
                Top up
              </button>
            </div>

            <div className="panel stack">
              <strong>PIN + spend controls</strong>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder="4–6 digit PIN"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busy}
                onClick={() => void savePin()}
              >
                Set PIN {card.pinSet ? "(set)" : ""}
              </button>
              <label className="stack" style={{ gap: "0.35rem" }}>
                <span className="muted">Daily limit (USD)</span>
                <input
                  type="number"
                  value={dailyLimit}
                  onChange={(e) => setDailyLimit(e.target.value)}
                />
              </label>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busy}
                onClick={() => void saveControls()}
              >
                Save limits
              </button>
            </div>
          </>
        ) : null}

        {message ? <SuccessMark label={message} /> : null}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </main>
  );
}
