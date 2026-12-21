"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { api, deviceFingerprint, formatMinor, loadUserId } from "@/lib/api";
import { ASSET_SCALE } from "@bitajo/shared";
import { StatusMessage, SuccessMark } from "@/components/ui";
import { t } from "@/lib/cms/ui-strings";
import { isAppScreenPreview, markAppScreenEmbed } from "@/lib/app-screen-preview";

type Tab = "send" | "request" | "split" | "recurring";

export default function SendPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("GH");
  const [tab, setTab] = useState<Tab>("send");
  const [handle, setHandle] = useState("");
  const [splitHandles, setSplitHandles] = useState("");
  const [assetCode, setAssetCode] = useState("USDT");
  const [toAssetCode, setToAssetCode] = useState("USDT");
  const [amount, setAmount] = useState("");
  const [pin, setPin] = useState("");
  const [note, setNote] = useState("");
  const [interval, setInterval] = useState<"daily" | "weekly" | "monthly">("monthly");
  const [preview, setPreview] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [assets, setAssets] = useState<string[]>(["GHS", "USD", "USDT", "USDC", "BTC"]);
  const [requests, setRequests] = useState<
    Array<{
      id: string;
      toHandle: string | null;
      assetCode: string;
      amountMinor: string;
      status: string;
      direction: "in" | "out";
      note: string | null;
    }>
  >([]);
  const [recurring, setRecurring] = useState<
    Array<{
      id: string;
      assetCode: string;
      amountMinor: string;
      interval: string;
      status: string;
      nextRunAt: string;
      memo: string | null;
    }>
  >([]);

  useEffect(() => {
    if (isAppScreenPreview()) {
      markAppScreenEmbed();
      setCountry("GH");
      setAssets(["GHS", "USD", "USDT", "USDC", "BTC"]);
      setAssetCode("GHS");
      setToAssetCode("GHS");
      setHandle("@ama");
      setAmount("7700");
      return;
    }
    setCountry(loadCountry() ?? "GH");
    if (!loadUserId()) router.replace("/login");
    const userId = loadUserId();
    if (!userId) return;
    void api.getBalances(userId).then((data) => {
      setCountry((data.countryCode as "NG" | "GH") || "GH");
      const codes = data.balances.map((b) => b.assetCode);
      const preferred = data.crossHoldEnabled
        ? ["NGN", "GHS", "USD", "USDT", "USDC", "BTC"]
        : data.countryCode === "NG"
          ? ["NGN", "USD", "USDT", "USDC", "BTC"]
          : ["GHS", "USD", "USDT", "USDC", "BTC"];
      const next = preferred.filter((a) => codes.includes(a) || a === "USD");
      setAssets(next);
      if (next[0]) {
        setAssetCode(next[0]);
        setToAssetCode(next[0]);
      }
    });
    void refreshLists(userId);
  }, [router]);

  async function refreshLists(userId: string) {
    try {
      const [req, rec] = await Promise.all([
        api.listMoneyRequests(userId),
        api.listRecurring(userId),
      ]);
      setRequests(req.items);
      setRecurring(rec.items);
    } catch {
      /* ignore until tables exist */
    }
  }

  function amountMinorOf() {
    const scale = ASSET_SCALE[assetCode as keyof typeof ASSET_SCALE] ?? 2;
    return BigInt(Math.round(Number(amount) * 10 ** scale)).toString();
  }

  async function onLookup() {
    setError(null);
    try {
      const res = await api.transferLookup(handle);
      setPreview(
        `${res.handle ? `@${res.handle} · ` : ""}${res.email} · ${res.phone} · ${res.countryCode}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lookup failed");
    }
  }

  async function attest(method: "face" | "voice") {
    if (method === "face") {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((t) => t.stop());
    } else if (typeof window !== "undefined" && "webkitSpeechRecognition" in window) {
      /* voice path: browser speech or mic grant */
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
    } else {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
    }
  }

  async function onSend(e: React.FormEvent) {
    e.preventDefault();
    const userId = loadUserId();
    if (!userId) return;
    setPending(true);
    setError(null);
    try {
      const method = window.confirm("Use face scan? Cancel for voice instead.")
        ? "face"
        : "voice";
      await attest(method);
      const presence = await api.attestPresence({
        userId,
        method,
        deviceFingerprint: deviceFingerprint(),
      });
      const res = await api.transferSend({
        userId,
        toHandle: handle,
        assetCode,
        toAssetCode: toAssetCode !== assetCode ? toAssetCode : undefined,
        amountMinor: amountMinorOf(),
        pin,
        memo: note || undefined,
        idempotencyKey: `web-xfer-${Date.now()}`,
        presenceToken: presence.presenceToken,
        deviceFingerprint: deviceFingerprint(),
      });
      const settledAsset = res.transfer.assetCode ?? toAssetCode;
      setReceipt(
        `${formatMinor(res.transfer.amountMinor, settledAsset)} ${settledAsset}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transfer failed");
    } finally {
      setPending(false);
    }
  }

  async function onRequest(e: React.FormEvent) {
    e.preventDefault();
    const userId = loadUserId();
    if (!userId) return;
    setPending(true);
    setError(null);
    try {
      const res = await api.createMoneyRequest({
        userId,
        toHandle: handle,
        assetCode,
        amountMinor: amountMinorOf(),
        note: note || undefined,
      });
      setReceipt(`Request sent · ${res.items.length} open`);
      await refreshLists(userId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setPending(false);
    }
  }

  async function onSplit(e: React.FormEvent) {
    e.preventDefault();
    const userId = loadUserId();
    if (!userId) return;
    setPending(true);
    setError(null);
    const handles = splitHandles
      .split(/[,;\n]+/)
      .map((h) => h.trim())
      .filter(Boolean);
    try {
      const res = await api.createMoneyRequest({
        userId,
        splitHandles: handles,
        assetCode,
        amountMinor: amountMinorOf(),
        note: note || "Split bill",
      });
      setReceipt(`Split created · ${res.items.length} people · group ${res.splitGroupId ?? "—"}`);
      await refreshLists(userId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Split failed");
    } finally {
      setPending(false);
    }
  }

  async function onRecurring(e: React.FormEvent) {
    e.preventDefault();
    const userId = loadUserId();
    if (!userId) return;
    setPending(true);
    setError(null);
    try {
      const res = await api.createRecurring({
        userId,
        toHandle: handle,
        assetCode,
        amountMinor: amountMinorOf(),
        interval,
        memo: note || undefined,
      });
      setReceipt(`Recurring ${res.item.interval} · next ${new Date(res.item.nextRunAt).toLocaleString()}`);
      await refreshLists(userId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Recurring failed");
    } finally {
      setPending(false);
    }
  }

  async function payRequest(requestId: string) {
    const userId = loadUserId();
    if (!userId || pin.length !== 6) {
      setError("Enter your 6-digit PIN to pay");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const res = await api.payMoneyRequest({
        userId,
        requestId,
        pin,
        idempotencyKey: `pay-req-${requestId}-${Date.now()}`,
      });
      setReceipt(`Paid · ${res.transfer.id}`);
      await refreshLists(userId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pay failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <AppShell country={country} title="Send">
      <div className="flow">
        <h1 style={{ fontSize: 32 }}>{t("app.home.send")} money</h1>
        <p className="muted">
          Pay people with @handle, email, or phone. Same-currency sends are free; sending into a
          different currency converts first (0.50% fee) then delivers.
        </p>

        <div className="seg" style={{ flexWrap: "wrap" }}>
          {(
            [
              ["send", "Send"],
              ["request", "Request"],
              ["split", "Split"],
              ["recurring", "Recurring"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={tab === id ? "on" : undefined}
              onClick={() => {
                setTab(id);
                setReceipt(null);
                setError(null);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {receipt ? (
          <div className="stub">
            <div className="top">
              <span className="stamp">✓</span>
              <SuccessMark label="Done" />
              <p className="muted" style={{ margin: 0 }}>
                {receipt}
              </p>
            </div>
            <div className="perf" />
            <div className="bot">
              <button className="btn btn-primary btn-block" type="button" onClick={() => setReceipt(null)}>
                Continue
              </button>
            </div>
          </div>
        ) : (
          <form
            className="stackv"
            onSubmit={(e) => {
              if (tab === "send") void onSend(e);
              else if (tab === "request") void onRequest(e);
              else if (tab === "split") void onSplit(e);
              else void onRecurring(e);
            }}
          >
            {tab === "split" ? (
              <label className="f">
                People to split with
                <textarea
                  rows={3}
                  placeholder="@ama, @kofi, friend@email.com"
                  value={splitHandles}
                  onChange={(e) => setSplitHandles(e.target.value)}
                  required
                />
                <span className="hint">Comma-separated @handles, emails, or phones. Amount splits evenly.</span>
              </label>
            ) : (
              <label className="f">
                {tab === "request" ? "From" : "To"}
                <div className="inputgrp">
                  <span className="addon">@</span>
                  <input
                    id="handle"
                    placeholder="@handle / email / phone"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    required
                  />
                </div>
                {preview ? <span className="hint up">{preview}</span> : null}
              </label>
            )}
            {tab !== "split" ? (
              <button className="btn btn-ghost btn-sm" type="button" onClick={() => void onLookup()}>
                Lookup recipient
              </button>
            ) : null}
            <div className="grid2" style={{ gap: 12 }}>
              <label className="f">
                Amount {tab === "split" ? "(total)" : ""}
                <input
                  id="amount"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </label>
              <label className="f">
                You send
                <select
                  id="asset"
                  value={assetCode}
                  onChange={(e) => {
                    setAssetCode(e.target.value);
                    if (tab !== "send") setToAssetCode(e.target.value);
                  }}
                >
                  {assets.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {tab === "send" ? (
              <label className="f">
                They receive
                <select
                  id="toAsset"
                  value={toAssetCode}
                  onChange={(e) => setToAssetCode(e.target.value)}
                >
                  {assets.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
                <span className="hint">
                  {toAssetCode === assetCode
                    ? "Same currency — free on Sawa"
                    : "Different currency — 0.50% convert fee, then free delivery"}
                </span>
              </label>
            ) : null}
            {tab === "recurring" ? (
              <label className="f">
                Cadence
                <select
                  value={interval}
                  onChange={(e) => setInterval(e.target.value as "daily" | "weekly" | "monthly")}
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </label>
            ) : null}
            <label className="f">
              Note <span className="hint">(optional)</span>
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Rent share" />
            </label>
            {tab === "send" || tab === "recurring" ? (
              <label className="f">
                Transaction PIN
                <input
                  id="pin"
                  inputMode="numeric"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  required={tab === "send"}
                />
              </label>
            ) : null}
            {tab === "send" ? (
              <div className="card soft kv">
                <div>
                  <span>Fee</span>
                  <b className="up">Free</b>
                </div>
                <div>
                  <span>Arrives</span>
                  <b>Instantly</b>
                </div>
              </div>
            ) : null}
            <button
              className="btn btn-primary btn-block"
              type="submit"
              disabled={pending || (tab === "send" && pin.length !== 6)}
            >
              {pending
                ? "Working…"
                : tab === "send"
                  ? `Send ${assetCode}`
                  : tab === "request"
                    ? "Request money"
                    : tab === "split"
                      ? "Create split"
                      : "Schedule recurring"}
            </button>
          </form>
        )}

        {requests.some((r) => r.direction === "in" && r.status === "OPEN") ? (
          <div className="stackv" style={{ marginTop: 16 }}>
            <h3 style={{ margin: 0 }}>Incoming requests</h3>
            <label className="f">
              PIN to pay
              <input
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
              />
            </label>
            {requests
              .filter((r) => r.direction === "in" && r.status === "OPEN")
              .map((r) => (
                <div key={r.id} className="card soft row between">
                  <div>
                    <strong>
                      {formatMinor(r.amountMinor, r.assetCode)} {r.assetCode}
                    </strong>
                    <p className="muted" style={{ margin: 0 }}>
                      {r.note || "Money request"}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={pending}
                    onClick={() => void payRequest(r.id)}
                  >
                    Pay
                  </button>
                </div>
              ))}
          </div>
        ) : null}

        {recurring.length > 0 && tab === "recurring" ? (
          <div className="stackv" style={{ marginTop: 16 }}>
            <h3 style={{ margin: 0 }}>Your schedules</h3>
            {recurring.map((r) => (
              <div key={r.id} className="card soft stackv">
                <div className="row between">
                  <strong>
                    {formatMinor(r.amountMinor, r.assetCode)} {r.assetCode}
                  </strong>
                  <span className="pill">{r.status}</span>
                </div>
                <p className="muted" style={{ margin: 0 }}>
                  {r.interval} · next {new Date(r.nextRunAt).toLocaleString()}
                  {r.memo ? ` · ${r.memo}` : ""}
                </p>
                <div className="row">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={pending || r.status !== "ACTIVE"}
                    onClick={() => {
                      const userId = loadUserId();
                      if (!userId) return;
                      void api
                        .setRecurringStatus(userId, r.id, "PAUSED")
                        .then(() => refreshLists(userId));
                    }}
                  >
                    Pause
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={pending}
                    onClick={() => {
                      const userId = loadUserId();
                      if (!userId) return;
                      void api
                        .setRecurringStatus(userId, r.id, "CANCELLED")
                        .then(() => refreshLists(userId));
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </div>
    </AppShell>
  );
}
