import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { mobileApi } from "@/lib/api";
import { t } from "@/lib/content";
import { getUserId } from "@/lib/session";
import {
  Button,
  ErrorText,
  Header,
  Muted,
  OkText,
  Panel,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

type Plan = {
  id: string;
  assetCode: string;
  amountMinor: string;
  interval: string;
  status: string;
  nextRunAt?: string;
  label?: string;
};

export default function VaultDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [plan, setPlan] = useState<Plan | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId || !id) return;
    try {
      const res = await mobileApi.listSavingsPlans(userId);
      const hit = (res.items ?? []).find((p) => p.id === id) ?? null;
      setPlan(hit);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.savings.loadFailed"));
    }
  }, [id]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const amount = Number(plan?.amountMinor || 0) / 100;
  const asset = (plan?.assetCode === "BTC" ? "BTC" : "USD") as "USD" | "BTC";

  async function topUp() {
    const userId = getUserId();
    if (!userId || !plan) return;
    setBusy(true);
    setError(null);
    try {
      await mobileApi.runSavings({
        userId,
        planId: plan.id,
        idempotencyKey: `sav-run-${plan.id}-${Date.now()}`,
      });
      setNote(t("mobile.vaultDetail.added"));
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.vaultDetail.runFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function withdraw() {
    const userId = getUserId();
    if (!userId || !plan) return;
    setBusy(true);
    setError(null);
    try {
      await mobileApi.unlockSavings({
        userId,
        assetCode: asset,
        amountMinor: plan.amountMinor,
        idempotencyKey: `sav-unlock-${plan.id}-${Date.now()}`,
      });
      setNote(t("mobile.vaultDetail.added"));
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.vaultDetail.unlockFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Header
        title={plan?.label ?? plan?.assetCode ?? t("mobile.vaultDetail.fallbackName")}
        onBack={() => router.back()}
      />
      <View style={styles.ringWrap}>
        <View style={[styles.ring, { borderColor: colors.brand }]}>
          <View style={styles.ringInner}>
            <Text style={styles.amt}>${amount.toLocaleString()}</Text>
            <Muted>{plan?.assetCode ?? "—"}</Muted>
          </View>
        </View>
      </View>

      <Panel soft>
        <Row label={t("mobile.vaultDetail.rate")} value={plan?.interval ?? "—"} />
        <Row label={t("mobile.vaultDetail.unlocks")} value={plan?.status ?? "—"} />
        <Row
          label={t("mobile.vaultDetail.autoSave")}
          value={
            plan?.nextRunAt
              ? new Date(plan.nextRunAt).toLocaleString()
              : "—"
          }
        />
        <Row
          label={t("mobile.vaultDetail.interest")}
          value={`${amount.toLocaleString()} ${plan?.assetCode ?? ""}`}
        />
      </Panel>

      {note ? <OkText>{note}</OkText> : null}
      <ErrorText>{error}</ErrorText>

      <View style={styles.actions}>
        <PrimaryButton
          label={t("mobile.vaultDetail.topUp")}
          busy={busy}
          disabled={!plan}
          onPress={() => void topUp()}
        />
        <Button
          label={t("mobile.vaultDetail.withdraw")}
          variant="ghost"
          block
          disabled={!plan || busy}
          onPress={() => void withdraw()}
        />
      </View>
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ringWrap: { alignItems: "center", marginVertical: spacing.md },
  ring: {
    width: 180,
    height: 180,
    borderRadius: 90,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  ringInner: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  amt: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.ink,
    fontFamily: fonts.displayExtra,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  label: { color: colors.muted, fontFamily: fonts.text },
  value: { color: colors.ink, fontWeight: "700", fontFamily: fonts.textSemi },
  actions: { gap: 10, marginTop: spacing.sm },
});
