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

export default function ConvertScreen() {
  const [amount, setAmount] = useState("10");
  const [pair, setPair] = useState("USDT/NGN");
  const [quote, setQuote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const fromAmountMinor = String(Math.round(Number(amount) * 1_000_000));
      const q = await mobileApi.createQuote({
        userId,
        pair,
        side: "sell",
        fromAmountMinor,
      });
      const accepted = await mobileApi.acceptQuote(userId, q.id);
      setQuote(
        `${accepted.fromAmountMinor} → ${accepted.toAmountMinor} (${accepted.status})`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Convert failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>Convert</Title>
      <Muted>Sell USDT for home fiat (KYC L1+).</Muted>
      <Field
        value={pair}
        onChangeText={setPair}
        placeholder="USDT/NGN or USDT/GHS"
      />
      <Field
        keyboardType="decimal-pad"
        value={amount}
        onChangeText={setAmount}
        placeholder="USDT amount"
      />
      <PrimaryButton label="Quote + accept" busy={busy} onPress={() => void run()} />
      <OkText>{quote}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
