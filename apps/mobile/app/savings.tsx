import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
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

type Plan = {
  id: string;
  assetCode: string;
  amountMinor: string;
  interval: string;
  status: string;
  nextRunAt?: string;
};

export default function SavingsScreen() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [amount, setAmount] = useState("25");
  const [asset, setAsset] = useState<"USD" | "BTC">("USD");
  const [interval, setInterval] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [unlockAmount, setUnlockAmount] = useState("10");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId) return;
    const res = await mobileApi.listSavingsPlans(userId);
    setPlans(res.items ?? []);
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
        interval,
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

  async function pauseOrResume(plan: Plan) {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res =
        plan.status === "PAUSED"
          ? await mobileApi.resumeSavings(userId, plan.id)
          : await mobileApi.pauseSavings(userId, plan.id);
      setMessage(`Plan ${res.plan.id} → ${res.plan.status}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(false);
    }
  }

  async function runNow(planId: string) {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.runSavings({
        userId,
        planId,
        idempotencyKey: `m-sv-run-${Date.now()}`,
      });
      setMessage(`Run ${res.execution.id} · ${res.execution.status}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Run failed");
    } finally {
      setBusy(false);
    }
  }

  async function unlock() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const scale = asset === "BTC" ? 1e8 : 100;
      const amountMinor = String(Math.round(Number(unlockAmount) * scale));
      const res = await mobileApi.unlockSavings({
        userId,
        assetCode: asset,
        amountMinor,
        idempotencyKey: `m-sv-ul-${Date.now()}`,
      });
      setMessage(`Unlocked ${res.amountMinor} ${res.assetCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unlock failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>Savings</Title>
      <Muted>Auto debit into USD or BTC — pause, run, unlock.</Muted>

      <View style={{ flexDirection: "row", gap: 16 }}>
        {(["USD", "BTC"] as const).map((a) => (
          <Pressable key={a} onPress={() => setAsset(a)}>
            <Text style={{ color: asset === a ? colors.brand : colors.muted, fontWeight: "700" }}>
              {a}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 16 }}>
        {(["daily", "weekly", "monthly"] as const).map((i) => (
          <Pressable key={i} onPress={() => setInterval(i)}>
            <Text
              style={{
                color: interval === i ? colors.brand : colors.muted,
                fontWeight: "700",
                textTransform: "capitalize",
              }}
            >
              {i}
            </Text>
          </Pressable>
        ))}
      </View>
      <Field
        keyboardType="decimal-pad"
        value={amount}
        onChangeText={setAmount}
        placeholder="Plan amount"
      />
      <PrimaryButton label="Create plan" busy={busy} onPress={() => void create()} />

      {plans.map((p) => (
        <Panel key={p.id}>
          <Text style={{ color: colors.ink, fontWeight: "700" }}>
            {p.assetCode} · {p.amountMinor} · {p.interval} · {p.status}
          </Text>
          {p.nextRunAt ? <Muted>{`Next ${new Date(p.nextRunAt).toLocaleString()}`}</Muted> : null}
          <PrimaryButton
            label={p.status === "PAUSED" ? "Resume" : "Pause"}
            busy={busy}
            onPress={() => void pauseOrResume(p)}
          />
          <GhostButton label="Run now" onPress={() => void runNow(p.id)} />
        </Panel>
      ))}
      {plans.length === 0 ? <Muted>No plans yet</Muted> : null}

      <Muted>Unlock saved balance to spendable wallet</Muted>
      <Field
        keyboardType="decimal-pad"
        value={unlockAmount}
        onChangeText={setUnlockAmount}
        placeholder="Unlock amount"
      />
      <PrimaryButton label="Unlock" busy={busy} onPress={() => void unlock()} />

      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
