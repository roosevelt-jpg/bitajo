import { useState } from "react";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import {
  ErrorText,
  Muted,
  OkText,
  Panel,
  PrimaryButton,
  Screen,
  Title,
} from "@/lib/ui";

export default function UsdScreen() {
  const [details, setDetails] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function ensure() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.ensureUsdAccount(userId);
      setDetails(
        `${res.bankName}\n${res.accountName}\nAcct ${res.accountNumber}\nRouting ${res.routingNumber}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "USD account failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>USD account</Title>
      <Muted>Receive account for ACH/wire (mock until live rails).</Muted>
      <PrimaryButton label="Show receive account" busy={busy} onPress={() => void ensure()} />
      {details ? (
        <Panel>
          <OkText>{details}</OkText>
        </Panel>
      ) : null}
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
