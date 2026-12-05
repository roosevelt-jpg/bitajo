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

export default function WithdrawScreen() {
  const [bankCode, setBankCode] = useState("058");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState<string | null>(null);
  const [amount, setAmount] = useState("100");
  const [pin, setPin] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function enquire() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.nameEnquiry({ userId, bankCode, accountNumber });
      setAccountName(res.accountName);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Name enquiry failed");
    } finally {
      setBusy(false);
    }
  }

  async function run() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const amountMinor = String(Math.round(Number(amount) * 100));
      const res = await mobileApi.payout({
        userId,
        bankCode,
        accountNumber,
        amountMinor,
        pin,
        idempotencyKey: `m-po-${Date.now()}`,
      });
      setMessage(`${res.payout.id} · ${res.payout.status}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Withdraw failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>Withdraw</Title>
      <Muted>Local bank payout — KYC L1 + PIN required.</Muted>
      <Field value={bankCode} onChangeText={setBankCode} placeholder="Bank code" />
      <Field
        value={accountNumber}
        onChangeText={setAccountNumber}
        placeholder="Account number"
        keyboardType="number-pad"
      />
      <PrimaryButton label="Name enquiry" busy={busy} onPress={() => void enquire()} />
      <OkText>{accountName}</OkText>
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
        placeholder="Transaction PIN"
      />
      <PrimaryButton
        label="Withdraw"
        busy={busy}
        disabled={pin.length !== 6}
        onPress={() => void run()}
      />
      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
