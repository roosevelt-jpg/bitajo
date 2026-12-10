import { useState } from "react";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import { t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import {
  ErrorText,
  Field,
  Muted,
  OkText,
  Panel,
  PrimaryButton,
  Screen,
  Title,
} from "@/lib/ui";
import { colors } from "@/lib/theme";

export default function DepositScreen() {
  const [amount, setAmount] = useState("1000");
  const [va, setVa] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function ensureVa() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.ensureVirtualAccount(userId);
      setVa(
        `${res.bankName ?? "Bank"} · ${res.accountNumber} (${res.assetCode})`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "VA failed");
    } finally {
      setBusy(false);
    }
  }

  async function simulate() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const minor = String(Math.round(Number(amount) * 100));
      const res = await mobileApi.simulateDeposit(
        userId,
        minor,
        `mobile-${Date.now()}`,
      );
      setMessage(`Credited · ${res.deposit.status}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Deposit failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>{t("mobile.deposit.title")}</Title>
      <Muted>Get a local virtual account or simulate a mock credit.</Muted>
      <PrimaryButton
        label="Show virtual account"
        busy={busy}
        onPress={() => void ensureVa()}
      />
      {va ? (
        <Panel soft>
          <Icon name="building" color={colors.brand} />
          <Muted>{va}</Muted>
        </Panel>
      ) : null}
      <Field
        keyboardType="decimal-pad"
        value={amount}
        onChangeText={setAmount}
        placeholder="Simulate amount"
      />
      <PrimaryButton label="Simulate deposit" busy={busy} onPress={() => void simulate()} />
      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
