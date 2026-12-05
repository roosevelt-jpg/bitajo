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

export default function CryptoWithdrawScreen() {
  const [asset, setAsset] = useState<"BTC" | "USDT" | "USDC">("USDT");
  const [amount, setAmount] = useState("10");
  const [address, setAddress] = useState("");
  const [network, setNetwork] = useState("TRC20");
  const [pin, setPin] = useState("");
  const [depositAddr, setDepositAddr] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function showDeposit() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    try {
      const res = await mobileApi.cryptoAddress({
        userId,
        assetCode: asset,
        network,
      });
      setDepositAddr(`${res.network}: ${res.address}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Address failed");
    } finally {
      setBusy(false);
    }
  }

  async function withdraw() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const scale = asset === "BTC" ? 1e8 : 1e6;
      const amountMinor = String(Math.round(Number(amount) * scale));
      const res = await mobileApi.cryptoWithdraw({
        userId,
        assetCode: asset,
        amountMinor,
        destinationAddress: address.trim(),
        network,
        pin,
        idempotencyKey: `m-cw-${Date.now()}`,
      });
      setMessage(`${res.withdrawal.id} · ${res.withdrawal.status}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Withdraw failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>Crypto</Title>
      <Muted>Deposit address + withdraw (PIN + cool-down apply).</Muted>
      <Field value={asset} onChangeText={(v) => setAsset(v as typeof asset)} placeholder="BTC|USDT|USDC" />
      <Field value={network} onChangeText={setNetwork} placeholder="Network" />
      <PrimaryButton label="Show deposit address" busy={busy} onPress={() => void showDeposit()} />
      <OkText>{depositAddr}</OkText>
      <Field value={address} onChangeText={setAddress} placeholder="Destination address" autoCapitalize="none" />
      <Field keyboardType="decimal-pad" value={amount} onChangeText={setAmount} placeholder="Amount" />
      <Field keyboardType="number-pad" secureTextEntry maxLength={6} value={pin} onChangeText={setPin} placeholder="PIN" />
      <PrimaryButton label="Withdraw crypto" busy={busy} disabled={pin.length !== 6} onPress={() => void withdraw()} />
      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
