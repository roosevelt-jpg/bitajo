import { useState } from "react";
import { Text, View } from "react-native";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import {
  ErrorText,
  Field,
  GhostButton,
  Muted,
  OkText,
  Panel,
  PrimaryButton,
  Screen,
  Title,
} from "@/lib/ui";
import { colors } from "@/lib/theme";

export default function CheckoutScreen() {
  const [orgId, setOrgId] = useState("");
  const [asset, setAsset] = useState("USDT");
  const [amount, setAmount] = useState("25");
  const [description, setDescription] = useState("Mobile checkout");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [widgetUrl, setWidgetUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [payerId, setPayerId] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function create() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.createCheckout({
        merchantUserId: userId,
        organizationId: orgId.trim() || undefined,
        assetCode: asset.trim().toUpperCase(),
        amountMinor: String(Math.round(Number(amount) * 100)),
        description: description.trim() || undefined,
        idempotencyKey: `m-co-${Date.now()}`,
      });
      setSessionId(res.session.id);
      setWidgetUrl(res.widgetUrl);
      setStatus(res.session.status);
      setMessage(`Session ${res.session.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setBusy(false);
    }
  }

  async function refresh() {
    if (!sessionId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.getCheckout(sessionId);
      setStatus(res.session.status);
      setMessage(
        `${res.session.amountMinor} ${res.session.assetCode} · ${res.session.status}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Load failed");
    } finally {
      setBusy(false);
    }
  }

  async function pay() {
    const userId = getUserId();
    if (!userId || !sessionId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.payCheckout({
        sessionId,
        payerUserId: payerId.trim() || userId,
      });
      setStatus(res.session.status);
      setMessage(`Paid · ${res.session.status}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pay failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>Checkout</Title>
      <Muted>Create a payment session and pay from a Bitajo wallet.</Muted>

      <Field
        autoCapitalize="none"
        value={orgId}
        onChangeText={setOrgId}
        placeholder="Organization id (optional)"
      />
      <Field value={asset} onChangeText={setAsset} placeholder="Asset (USDT, USD…)" />
      <Field
        keyboardType="decimal-pad"
        value={amount}
        onChangeText={setAmount}
        placeholder="Amount"
      />
      <Field
        value={description}
        onChangeText={setDescription}
        placeholder="Description"
      />
      <PrimaryButton label="Create session" busy={busy} onPress={() => void create()} />

      {sessionId ? (
        <Panel>
          <Text style={{ color: colors.brand, fontWeight: "700" }}>{sessionId}</Text>
          <Muted>{`Status ${status ?? "—"}`}</Muted>
          {widgetUrl ? <Muted>{widgetUrl}</Muted> : null}
        </Panel>
      ) : null}

      <GhostButton label="Refresh session" onPress={() => void refresh()} />

      <Muted>Pay as (defaults to you)</Muted>
      <Field
        autoCapitalize="none"
        value={payerId}
        onChangeText={setPayerId}
        placeholder="Payer user id"
      />
      <PrimaryButton
        label="Pay session"
        busy={busy}
        disabled={!sessionId}
        onPress={() => void pay()}
      />

      <View />
      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
