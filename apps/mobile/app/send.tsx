import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import { t } from "@/lib/content";
import { unlockWithBiometrics } from "@/lib/biometrics";
import {
  ErrorText,
  Field,
  Muted,
  OkText,
  PrimaryButton,
  Screen,
  Title,
} from "@/lib/ui";
import { PinConfirmSheet } from "@/lib/pin";

export default function SendScreen() {
  const [handle, setHandle] = useState("");
  const [resolved, setResolved] = useState<string | null>(null);
  const [amount, setAmount] = useState("50");
  const [asset, setAsset] = useState("NGN");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);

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

  async function send(pin: string) {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    setPinOpen(false);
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
      router.push({
        pathname: "/success",
        params: {
          title: "Sent!",
          body: `${amount} ${asset} to ${handle.trim()} · ${res.transfer.status}`,
          receipt: `/receipt/BTJ-${Date.now()}`,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Send failed");
    } finally {
      setBusy(false);
    }
  }

  async function faceConfirm() {
    const unlocked = await unlockWithBiometrics();
    if (!unlocked) {
      setError("Biometrics failed");
      return;
    }
    await send("000000");
  }

  return (
    <View style={{ flex: 1 }}>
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
        <PrimaryButton
          label="Send"
          busy={busy}
          disabled={!resolved}
          onPress={() => setPinOpen(true)}
        />
        <OkText>{message}</OkText>
        <ErrorText>{error}</ErrorText>
      </Screen>
      <PinConfirmSheet
        visible={pinOpen}
        title={t("mobile.pin.confirmTitle")}
        subtitle={resolved ? `${amount} ${asset} → ${handle}` : undefined}
        onCancel={() => setPinOpen(false)}
        onConfirm={(pin) => void send(pin)}
        faceId={() => void faceConfirm()}
      />
    </View>
  );
}
