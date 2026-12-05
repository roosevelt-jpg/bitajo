import { useState } from "react";
import { Text } from "react-native";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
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

export default function UsdScreen() {
  const [details, setDetails] = useState<{
    bankName: string;
    accountName: string;
    accountNumber: string;
    routingNumber: string;
    swiftCode?: string | null;
  } | null>(null);
  const [simAmount, setSimAmount] = useState("100");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function ensure() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.ensureUsdAccount(userId);
      setDetails(res);
      setMessage("Receive account ready");
    } catch (err) {
      setError(err instanceof Error ? err.message : "USD account failed");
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
      const res = await mobileApi.simulateUsdInbound({
        userId,
        amountMinor: String(Math.round(Number(simAmount) * 100)),
        providerRef: `m-usd-${Date.now()}`,
      });
      setMessage(`Inbound ${res.deposit.id} · ${res.deposit.status}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Simulate failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>USD account</Title>
      <Muted>Receive ACH/wire details (mock until live rails).</Muted>
      <PrimaryButton label="Show receive account" busy={busy} onPress={() => void ensure()} />
      {details ? (
        <Panel>
          <Text style={{ color: colors.text, fontWeight: "700" }}>{details.bankName}</Text>
          <Muted>{details.accountName}</Muted>
          <Muted>{`Account ${details.accountNumber}`}</Muted>
          <Muted>{`Routing ${details.routingNumber}`}</Muted>
          {details.swiftCode ? <Muted>{`SWIFT ${details.swiftCode}`}</Muted> : null}
        </Panel>
      ) : null}

      <Muted>Sandbox: simulate inbound USD</Muted>
      <Field
        keyboardType="decimal-pad"
        value={simAmount}
        onChangeText={setSimAmount}
        placeholder="USD amount"
      />
      <PrimaryButton label="Simulate inbound" busy={busy} onPress={() => void simulate()} />

      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
