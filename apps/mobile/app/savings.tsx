import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import {
  ErrorText,
  Header,
  IconButton,
  Muted,
  OkText,
  Panel,
  ProgressBar,
  Screen,
} from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

type Plan = {
  id: string;
  assetCode: string;
  amountMinor: string;
  interval: string;
  status: string;
  nextRunAt?: string;
  label?: string;
};

const DEMO_VAULTS = [
  {
    id: "japa",
    name: "Japa fund",
    kind: "Locked" as const,
    saved: 1200,
    target: 5000,
    rate: "7% p.a.",
  },
  {
    id: "emergency",
    name: "Emergency",
    kind: "Flex" as const,
    saved: 640,
    target: 1000,
    rate: "4% p.a.",
  },
];

export default function SavingsScreen() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  const totalSaved = DEMO_VAULTS.reduce((s, v) => s + v.saved, 0);

  return (
    <Screen>
      <Header
        title="Savings"
        onBack={() => router.back()}
        right={
          <IconButton
            name="plus"
            onPress={() => router.push("/vault-new")}
            accessibilityLabel="New vault"
          />
        }
      />

      <Panel style={styles.hero}>
        <Text style={styles.heroSmall}>Total saved</Text>
        <Text style={styles.heroBig}>${totalSaved.toLocaleString()}</Text>
        <Text style={styles.heroEarn}>+$18.22 earned</Text>
      </Panel>

      {DEMO_VAULTS.map((v) => (
        <Pressable
          key={v.id}
          style={styles.vault}
          onPress={() => router.push(`/savings/${v.id}`)}
        >
          <View style={styles.vaultRow}>
            <Text style={styles.vaultName}>{v.name}</Text>
            <View
              style={[
                styles.pill,
                v.kind === "Locked" ? styles.pillBrand : styles.pillUp,
              ]}
            >
              <Text
                style={[
                  styles.pillText,
                  v.kind === "Locked" ? { color: colors.brand } : { color: colors.up },
                ]}
              >
                {v.kind}
              </Text>
            </View>
          </View>
          <View style={styles.vaultRow}>
            <Text style={styles.vaultAmt}>
              ${v.saved.toLocaleString()} of ${v.target.toLocaleString()}
            </Text>
            <Muted>{v.rate}</Muted>
          </View>
          <ProgressBar pct={(v.saved / v.target) * 100} />
        </Pressable>
      ))}

      {plans.length ? <Text style={styles.section}>Auto plans</Text> : null}
      {plans.map((p) => (
        <Panel key={p.id} soft>
          <Text style={styles.planTitle}>
            {p.label ?? p.assetCode} · {p.interval} · {p.status}
          </Text>
          {p.nextRunAt ? <Muted>{`Next ${new Date(p.nextRunAt).toLocaleString()}`}</Muted> : null}
          <Pressable
            onPress={() => {
              setMessage(`Open ${p.id}`);
              router.push(`/savings/${p.id}`);
            }}
          >
            <Text style={styles.link}>View</Text>
          </Pressable>
        </Panel>
      ))}

      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
    gap: 4,
  },
  heroSmall: { color: "rgba(255,255,255,0.8)", fontFamily: fonts.text, fontSize: 13 },
  heroBig: {
    color: colors.onBrand,
    fontSize: 36,
    fontWeight: "800",
    fontFamily: fonts.displayExtra,
    letterSpacing: -1,
  },
  heroEarn: { color: colors.lime, fontFamily: fonts.textSemi, fontWeight: "600" },
  vault: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 8,
  },
  vaultRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  vaultName: { color: colors.ink, fontWeight: "700", fontFamily: fonts.textBold, fontSize: 16 },
  vaultAmt: { color: colors.ink, fontFamily: fonts.textSemi, fontWeight: "600" },
  pill: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  pillBrand: { backgroundColor: colors.brandSoft },
  pillUp: { backgroundColor: colors.upSoft },
  pillText: { fontSize: 12, fontWeight: "700", fontFamily: fonts.textBold },
  section: {
    marginTop: spacing.sm,
    fontFamily: fonts.displaySemi,
    fontWeight: "700",
    color: colors.ink,
    fontSize: 16,
  },
  planTitle: { color: colors.ink, fontWeight: "700", fontFamily: fonts.textSemi },
  link: { color: colors.brand, fontFamily: fonts.textSemi, fontWeight: "600", marginTop: 6 },
});
