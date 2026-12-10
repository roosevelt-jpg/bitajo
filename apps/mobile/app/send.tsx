import { useState } from "react";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import {
  ErrorText,
  Field,
  Muted,
  OkText,
  PrimaryButton,
  Screen,
  Title,
} from "@/lib/ui";
import { t } from "@/lib/content";

export default function SendScreen() {
  const [handle, setHandle] = useState("");
  const [resolved, setResolved] = useState<string | null>(null);
  const [amount, setAmount] = useState("50");
  const [asset, setAsset] = useState("NGN");
  const [pin, setPin] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function lookup() {
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.transferLookup(handle.trim());
      setResolved(`${res.email} · ${res.countryCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lookup failed");
    } finally {
      setBusy(false);
    }
  }

  async function send() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const amountMinor = String(Math.round(Number(amount) * 100));
      const res = await mobileApi.transferSend({
        userId,
        toHandle: handle.trim(),
        assetCode: asset,
        amountMinor,
        pin,
        idempotencyKey: `m-tx-${Date.now()}`,
      });
      setMessage(`${res.transfer.id} · ${res.transfer.status}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Send failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>{t("mobile.send.title")}</Title>
      <Muted>Peer transfer to another Bitajo user (email or phone).</Muted>
      <Field
        autoCapitalize="none"
        value={handle}
        onChangeText={setHandle}
        placeholder="Email or phone"
      />
      <PrimaryButton label="Lookup" busy={busy} onPress={() => void lookup()} />
      <OkText>{resolved}</OkText>
      <Field value={asset} onChangeText={setAsset} placeholder="Asset (NGN/GHS/USD…)" />
      <Field
        keyboardType="decimal-pad"
        value={amount}
        onChangeText={setAmount}
        placeholder="Amount"
      />
      <Field
        keyboardType="number-pad"
        secureTextEntry
        maxLength={6}
        value={pin}
        onChangeText={setPin}
        placeholder="PIN"
      />
      <PrimaryButton
        label="Send"
        busy={busy}
        disabled={pin.length !== 6}
        onPress={() => void send()}
      />
      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
