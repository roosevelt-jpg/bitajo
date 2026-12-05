import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";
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
import { colors } from "@/lib/theme";

export default function SavingsScreen() {
  const [plans, setPlans] = useState<
    Array<{ id: string; assetCode: string; amountMinor: string; status: string }>
  >([]);
  const [amount, setAmount] = useState("25");
  const [asset, setAsset] = useState<"USD" | "BTC">("USD");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId) return;
    const res = await mobileApi.listSavingsPlans(userId);
    setPlans(res.items ?? res.plans ?? []);
  }, []);

  useEffect(() => {
    void refresh().catch((err) =>
      setError(err instanceof Error ? err.message : "Load failed"),
    );
  }, [refresh]);

  async function create() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const scale = asset === "BTC" ? 1e8 : 100;
      const amountMinor = String(Math.round(Number(amount) * scale));
      const res = await mobileApi.createSavingsPlan({
        userId,
        assetCode: asset,
        amountMinor,
        interval: "weekly",
        label: "Mobile plan",
      });
      setMessage(`Plan ${res.plan.id} · ${res.plan.status}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>Savings</Title>
      <Muted>Auto weekly debit into USD or BTC savings.</Muted>
      <Field value={asset} onChangeText={(v) => setAsset(v as "USD" | "BTC")} placeholder="USD or BTC" />
      <Field keyboardType="decimal-pad" value={amount} onChangeText={setAmount} placeholder="Amount" />
      <PrimaryButton label="Create weekly plan" busy={busy} onPress={() => void create()} />
      {plans.map((p) => (
        <View key={p.id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
          <Text style={{ color: colors.text }}>
            {p.assetCode} · {p.amountMinor} · {p.status}
          </Text>
        </View>
      ))}
      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
